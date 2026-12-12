import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import * as WebBrowser from "expo-web-browser";
import { useTheme } from "../../context/ThemeContext";
import { useAuth } from "../../context/AuthContext";
import {
  fetchStudyMaterials,
  fetchStudyMaterialCategories,
  getSignedDocumentUrl,
} from "../../services/studyMaterialService";
import { DatabaseStudentDocument } from "../../types/supabase";
import Skeleton from "../../components/ui/Skeleton";

function formatFileSize(bytes: number): string {
  const num = Number(bytes) || 0;
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
}

function getFileExtension(fileName: string, mimeType: string): string {
  const ext = String(fileName || "").split(".").pop()?.toUpperCase();
  if (ext && ext.length <= 5) return ext;
  if (mimeType?.includes("pdf")) return "PDF";
  if (mimeType?.includes("image")) return "IMG";
  return "DOC";
}

export default function StudyMaterialScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { user } = useAuth();

  const [documents, setDocuments] = useState<DatabaseStudentDocument[]>([]);
  const [categories, setCategories] = useState<string[]>(["All", "Test Papers"]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [openingDocId, setOpeningDocId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [docs, cats] = await Promise.all([
        fetchStudyMaterials(selectedCategory),
        fetchStudyMaterialCategories(),
      ]);
      setDocuments(docs);
      setCategories(cats);
    } catch (err) {
      console.error("Failed to load study materials:", err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [selectedCategory]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = () => {
    setIsRefreshing(true);
    loadData();
  };

  const filteredDocuments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return documents;
    return documents.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.file_name.toLowerCase().includes(q) ||
        (d.description && d.description.toLowerCase().includes(q))
    );
  }, [documents, searchQuery]);

  const handleOpenDocument = async (
    doc: DatabaseStudentDocument,
    asAttachment = false
  ) => {
    if (!user) {
      Alert.alert(
        "Login Required",
        "Please sign in to download study materials and test papers.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Sign In", onPress: () => router.push("/welcome") },
        ]
      );
      return;
    }

    try {
      setOpeningDocId(doc.id);
      const signedUrl = await getSignedDocumentUrl(doc, asAttachment);

      setDocuments((prev) =>
        prev.map((item) =>
          item.id === doc.id
            ? { ...item, download_count: (item.download_count || 0) + 1 }
            : item
        )
      );

      if (asAttachment) {
        await Linking.openURL(signedUrl);
      } else {
        try {
          await WebBrowser.openBrowserAsync(signedUrl);
        } catch {
          await Linking.openURL(signedUrl);
        }
      }
    } catch (err: any) {
      if (err?.message === "AUTH_REQUIRED") {
        router.push("/welcome");
        return;
      }
      Alert.alert(
        "Download Error",
        err?.message || "Unable to open this file right now. Please try again."
      );
    } finally {
      setOpeningDocId(null);
    }
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={["top"]}
    >
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <View>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
            Study Material
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
            Test papers, notes &amp; solved handouts
          </Text>
        </View>

        <View
          style={[
            styles.countPill,
            { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
          ]}
        >
          <Ionicons name="folder-open-outline" size={14} color={colors.primary} />
          <Text style={[styles.countPillText, { color: colors.textPrimary }]}>
            {documents.length} Files
          </Text>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchWrap}>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search-outline" size={18} color={colors.textSecondary} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search papers, notes..."
            placeholderTextColor={colors.textSecondary}
            style={[styles.searchInput, { color: colors.textPrimary }]}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery("")}>
              <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
            </Pressable>
          )}
        </View>
      </View>

      {/* Category Chips */}
      <View style={styles.categoriesContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesScroll}
        >
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <Pressable
                key={cat}
                style={[
                  styles.categoryChip,
                  {
                    backgroundColor: isSelected ? colors.primary : colors.surface,
                    borderColor: isSelected ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => setSelectedCategory(cat)}
              >
                <Text
                  style={[
                    styles.categoryChipText,
                    { color: isSelected ? "#FFFFFF" : colors.textSecondary },
                    isSelected && styles.categoryChipTextActive,
                  ]}
                >
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Content List */}
      <ScrollView
        contentContainerStyle={styles.contentScroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {isLoading ? (
          <View style={styles.loadingList}>
            {[1, 2, 3].map((k) => (
              <View
                key={k}
                style={[
                  styles.docCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Skeleton width="35%" height={18} borderRadius={6} />
                <Skeleton
                  width="88%"
                  height={22}
                  borderRadius={6}
                  style={{ marginTop: 10 }}
                />
                <Skeleton
                  width="65%"
                  height={14}
                  borderRadius={6}
                  style={{ marginTop: 8 }}
                />
              </View>
            ))}
          </View>
        ) : filteredDocuments.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons
              name="document-text-outline"
              size={54}
              color={colors.textSecondary}
            />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              No documents found
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              {searchQuery
                ? "Try a different keyword or clear your search filter."
                : "New test papers and study notes will appear here once uploaded."}
            </Text>
          </View>
        ) : (
          filteredDocuments.map((doc) => {
            const ext = getFileExtension(doc.file_name, doc.mime_type);
            const isOpening = openingDocId === doc.id;

            return (
              <View
                key={doc.id}
                style={[
                  styles.docCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={styles.docTopRow}>
                  <View
                    style={[
                      styles.extBadge,
                      {
                        backgroundColor: isDark ? "#1E293B" : "#EEF2FF",
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name="document-outline"
                      size={13}
                      color={colors.primary}
                    />
                    <Text style={[styles.extText, { color: colors.primary }]}>
                      {ext}
                    </Text>
                  </View>

                  <Text
                    style={[styles.categoryLabel, { color: colors.textSecondary }]}
                  >
                    {doc.category}
                  </Text>
                </View>

                <Text style={[styles.docTitle, { color: colors.textPrimary }]}>
                  {doc.title}
                </Text>

                {doc.description ? (
                  <Text
                    style={[styles.docDesc, { color: colors.textSecondary }]}
                    numberOfLines={2}
                  >
                    {doc.description}
                  </Text>
                ) : null}

                <View style={styles.metaRow}>
                  <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                    {formatFileSize(doc.file_size)}
                  </Text>
                  <Text style={[styles.metaDot, { color: colors.textSecondary }]}>
                    &bull;
                  </Text>
                  <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                    {new Date(doc.created_at).toLocaleDateString()}
                  </Text>
                </View>

                <View style={styles.actionRow}>
                  <Pressable
                    style={[
                      styles.secondaryBtn,
                      {
                        backgroundColor: colors.surfaceAlt,
                        borderColor: colors.border,
                      },
                    ]}
                    disabled={isOpening}
                    onPress={() => handleOpenDocument(doc, false)}
                  >
                    <Ionicons
                      name="eye-outline"
                      size={16}
                      color={colors.textPrimary}
                    />
                    <Text
                      style={[
                        styles.secondaryBtnText,
                        { color: colors.textPrimary },
                      ]}
                    >
                      View
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[
                      styles.primaryBtn,
                      { backgroundColor: colors.primary, opacity: isOpening ? 0.7 : 1 },
                    ]}
                    disabled={isOpening}
                    onPress={() => handleOpenDocument(doc, true)}
                  >
                    {isOpening ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Ionicons name="download-outline" size={16} color="#FFFFFF" />
                    )}
                    <Text style={styles.primaryBtnText}>
                      {isOpening ? "Opening..." : "Download"}
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 12,
    marginTop: 2,
    fontWeight: "500",
  },
  countPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  countPillText: {
    fontSize: 12,
    fontWeight: "700",
  },
  searchWrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  categoriesContainer: {
    paddingVertical: 12,
  },
  categoriesScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: "600",
  },
  categoryChipTextActive: {
    fontWeight: "700",
  },
  contentScroll: {
    paddingHorizontal: 16,
    paddingBottom: 28,
    gap: 12,
  },
  loadingList: {
    gap: 12,
  },
  docCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 8,
  },
  docTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  extBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  extText: {
    fontSize: 11,
    fontWeight: "800",
  },
  categoryLabel: {
    fontSize: 12,
    fontWeight: "600",
  },
  docTitle: {
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 22,
  },
  docDesc: {
    fontSize: 13,
    lineHeight: 19,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 2,
  },
  metaText: {
    fontSize: 12,
    fontWeight: "500",
  },
  metaDot: {
    fontSize: 12,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 6,
  },
  secondaryBtn: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: "600",
  },
  primaryBtn: {
    flex: 1.4,
    height: 40,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  primaryBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  emptyContainer: {
    paddingVertical: 56,
    alignItems: "center",
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "700",
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: "center",
    marginTop: 6,
    lineHeight: 19,
  },
});
