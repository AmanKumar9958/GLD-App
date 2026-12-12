import { supabase } from "./supabase";
import { DatabaseStudentDocument } from "../types/supabase";

const BUCKET_NAME = "student-documents";

const DEFAULT_DOC_CATEGORIES = [
  "All",
  "Test Papers",
  "Previous Year Papers",
  "Notes & Formula Sheets",
  "SSC / Court Sets",
  "Banking & Insurance",
  "Railways & Defence",
  "State Govt Exams",
  "Typing & Computer Skill",
  "Board Exams",
  "Current Affairs",
  "Syllabus & Exam Pattern",
  "Practice Worksheets & Assignments",
  "Answer Keys & Solutions",
  "General Study Material",
];

/**
 * Fetch published study material documents from Supabase.
 */
export async function fetchStudyMaterials(
  category?: string
): Promise<DatabaseStudentDocument[]> {
  let query = supabase
    .from("student_documents")
    .select("*")
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  if (category && category !== "All") {
    query = query.eq("category", category);
  }

  const { data, error } = await query;
  if (error) {
    console.error("Error fetching study material:", error);
    throw error;
  }

  return (data || []) as DatabaseStudentDocument[];
}

/**
 * Fetch unique document categories.
 */
export async function fetchStudyMaterialCategories(): Promise<string[]> {
  const { data, error } = await supabase
    .from("student_documents")
    .select("category")
    .eq("is_published", true);

  if (error || !data) {
    return DEFAULT_DOC_CATEGORIES;
  }

  const set = new Set<string>(["All"]);
  data.forEach((item) => {
    if (item.category && item.category.trim()) {
      set.add(item.category.trim());
    }
  });

  if (set.size === 1) {
    return DEFAULT_DOC_CATEGORIES;
  }

  return Array.from(set);
}

/**
 * Generate a 5-minute signed URL from private bucket 'student-documents'.
 * Requires an authenticated student session.
 */
export async function getSignedDocumentUrl(
  doc: DatabaseStudentDocument,
  asAttachment = false
): Promise<string> {
  const { data: authData } = await supabase.auth.getUser();
  if (!authData?.user) {
    throw new Error("AUTH_REQUIRED");
  }

  const options = asAttachment ? { download: doc.file_name } : undefined;
  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .createSignedUrl(doc.file_path, 300, options);

  if (error || !data?.signedUrl) {
    console.error("Error generating mobile signed URL:", error);
    throw new Error(error?.message || "Unable to open document");
  }

  try {
    await supabase.rpc("increment_document_download", { doc_id: doc.id });
  } catch {
    // non-blocking counter
  }

  return data.signedUrl;
}
