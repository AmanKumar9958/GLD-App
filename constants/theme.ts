import { Platform, ViewStyle } from "react-native";

export const PALETTE = {
  paper: {
    light: "#F7F4EE",
    warm: "#EFEBE2",
    recessed: "#EFEBE2",
    card: "#FCFBF8",
    dark: "#141416",
  },
  ink: {
    primary: "#18181B",
    secondary: "#52504A",
    muted: "#736E66",
    hairline: "rgba(24, 24, 27, 0.10)",
    borderMedium: "rgba(24, 24, 27, 0.18)",
  },
  arena: {
    bg: "#141416",
    surface: "#1C1C1F",
    raised: "#26262A",
    text: "#EFECE6",
    secondary: "#A6A29A",
    muted: "#858179",
    hairline: "rgba(239, 236, 230, 0.10)",
    borderMedium: "rgba(239, 236, 230, 0.18)",
  },
  accent: {
    amber: "#B45309",
    vermilion: "#C2410C",
    emerald: "#15803D",
    mint: "#4CC38A",
    blue: "#1D4ED8",
    crimson: "#B91C1C",
  },
  semanticSurface: {
    amberSoft: "#FDF8F2",
    emeraldSoft: "#EDF5EE",
    crimsonSoft: "#FEF2F2",
    blueSoft: "#EFF6FF",
  },
} as const;

export const FONTS = {
  heading: "Outfit_600SemiBold",
  headingMedium: "Outfit_500Medium",
  headingBold: "Outfit_700Bold",
  body: "Inter_400Regular",
  bodyMedium: "Inter_500Medium",
  bodySemiBold: "Inter_600SemiBold",
  mono: "JetBrainsMono_400Regular",
  monoMedium: "JetBrainsMono_500Medium",
  monoSemiBold: "JetBrainsMono_600SemiBold",
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
} as const;

export const RADII = {
  tag: 6,
  control: 8,
  card: 12,
  modal: 16,
  full: 9999,
} as const;

export const SHADOWS: Record<"subtle" | "card" | "none", ViewStyle> = {
  none: {},
  subtle: Platform.select({
    ios: {
      shadowColor: "#18181B",
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.04,
      shadowRadius: 2,
    },
    android: {
      elevation: 1,
    },
    default: {},
  }) as ViewStyle,
  card: Platform.select({
    ios: {
      shadowColor: "#18181B",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 6,
    },
    android: {
      elevation: 2,
    },
    default: {},
  }) as ViewStyle,
};
