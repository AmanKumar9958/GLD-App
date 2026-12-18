import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { LayoutAnimation } from "react-native";
import { mmkv } from "../utils/storage";

export type ThemeMode = "light" | "dark";

export type AppThemeColors = {
  background: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  primary: string;
  textPrimary: string;
  textSecondary: string;
  tabInactive: string;
  overlay: string;
  danger: string;
  warning: string;
  white: string;
};

type ThemeContextValue = {
  mode: ThemeMode;
  isDark: boolean;
  colors: AppThemeColors;
  toggleTheme: () => void;
};

const THEME_STORAGE_KEY = "gld-app-theme";

const lightColors: AppThemeColors = {
  background: "#F7F4EE",
  surface: "#FCFBF8",
  surfaceAlt: "#EFEBE2",
  border: "rgba(24, 24, 27, 0.10)",
  primary: "#B45309",
  textPrimary: "#18181B",
  textSecondary: "#52504A",
  tabInactive: "#736E66",
  overlay: "rgba(24, 24, 27, 0.45)",
  danger: "#B91C1C",
  warning: "#C2410C",
  white: "#FCFBF8",
};

const darkColors: AppThemeColors = {
  background: "#141416",
  surface: "#1C1C1F",
  surfaceAlt: "#26262A",
  border: "rgba(239, 236, 230, 0.12)",
  primary: "#B45309",
  textPrimary: "#EFECE6",
  textSecondary: "#A6A29A",
  tabInactive: "#858179",
  overlay: "rgba(10, 10, 12, 0.65)",
  danger: "#EF4444",
  warning: "#F59E0B",
  white: "#EFECE6",
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>("light");

  useEffect(() => {
    let active = true;
    try {
      const stored = mmkv.getString(THEME_STORAGE_KEY);
      if (active && (stored === "dark" || stored === "light")) {
        setMode(stored);
      }
    } catch {
      // keep default
    }
    return () => { active = false; };
  }, []);

  useEffect(() => {
    try {
      mmkv.set(THEME_STORAGE_KEY, mode);
    } catch {
      // keep UI responsive
    }
  }, [mode]);

  // ← useCallback so toggleTheme is the same function reference forever
  // Without this, every ThemeProvider render produces a new toggleTheme,
  // which invalidates the useMemo below and re-renders all consumers
  const toggleTheme = useCallback(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setMode((prev) => (prev === "light" ? "dark" : "light"));
  }, []);

  const value = useMemo(
    () => ({
      mode,
      isDark: mode === "dark",
      colors: mode === "dark" ? darkColors : lightColors,
      toggleTheme,
    }),
    [mode, toggleTheme]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider.");
  }
  return context;
}