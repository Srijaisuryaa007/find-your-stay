import { useColorScheme } from "react-native";

export const BRAND_PALETTE = {
  aubergine: "#241B2F",
  aubergineDark: "#191221",
  aubergineLight: "#342844",
  searchBg: "#312640",
  headerPillBg: "rgba(255, 255, 255, 0.12)",
  headerSubtle: "#EDEBF0",
  headerMuted: "#B9B2C2",
  gold: "#C8921F",
  goldDark: "#A97914",
  emerald: "#0F766E",
  emeraldText: "#0F6259",
  emeraldBg: "#E6F2F0",
};

export const LIGHT_COLORS = {
  ...BRAND_PALETTE,
  bg: "#F6F6F4",
  card: "#FFFFFF",
  text: "#141413",
  textMuted: "#5B5B57",
  textSubtle: "#868680",
  border: "#E3E3DE",
  borderSoft: "#ECECE8",
  primary: "#241B2F",
  primaryText: "#FFFFFF",
  accent: "#C8921F",
  accentText: "#FFFFFF",
  accentBg: "#E6F2F0",
  accentTextEmerald: "#0F6259",
  secondaryBg: "#F1F1EE",
  amberBg: "#F6EFE0",
  amberText: "#8A5E0A",
  danger: "#B91C1C",
  dangerBg: "#F8ECEC",
};

export const DARK_COLORS = {
  ...BRAND_PALETTE,
  bg: "#F6F6F4",
  card: "#FFFFFF",
  text: "#141413",
  textMuted: "#5B5B57",
  textSubtle: "#868680",
  border: "#E3E3DE",
  borderSoft: "#ECECE8",
  primary: "#241B2F",
  primaryText: "#FFFFFF",
  accent: "#C8921F",
  accentText: "#FFFFFF",
  accentBg: "#E6F2F0",
  accentTextEmerald: "#0F6259",
  secondaryBg: "#F1F1EE",
  amberBg: "#F6EFE0",
  amberText: "#8A5E0A",
  danger: "#B91C1C",
  dangerBg: "#F8ECEC",
};

export const DISPLAY_FONT = {
  semiBold: "PlusJakartaSans_600SemiBold",
  bold: "PlusJakartaSans_700Bold",
  extraBold: "PlusJakartaSans_800ExtraBold",
} as const;

export const FONT_FAMILY = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semiBold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
  extraBold: "Inter_800ExtraBold",
} as const;

export const TYPOGRAPHY = {
  display: {
    fontFamily: DISPLAY_FONT.extraBold,
    fontSize: 25,
    lineHeight: 31,
    letterSpacing: -0.65,
  },
  title: {
    fontFamily: DISPLAY_FONT.bold,
    fontSize: 21,
    lineHeight: 27,
    letterSpacing: -0.45,
  },
  sectionTitle: {
    fontFamily: DISPLAY_FONT.bold,
    fontSize: 16.5,
    lineHeight: 22,
    letterSpacing: -0.25,
  },
  cardTitle: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 15,
    lineHeight: 21,
    letterSpacing: -0.15,
  },
  body: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 14,
    lineHeight: 21,
    letterSpacing: 0,
  },
  bodyMedium: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 13,
    lineHeight: 19,
  },
  caption: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 12,
    lineHeight: 16,
  },
  eyebrow: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.9,
    textTransform: "uppercase" as const,
  },
  badge: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.1,
  },
  price: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12,
    lineHeight: 16,
    fontVariant: ["tabular-nums" as const],
  },
  priceLarge: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
    fontVariant: ["tabular-nums" as const],
  },
} as const;

export const SPACE = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const RADIUS = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  pill: 999,
} as const;

export const MOTION = {
  pressScale: 0.975,
  springSnappy: { damping: 20, stiffness: 320, mass: 0.8 },
  springGentle: { damping: 18, stiffness: 220, mass: 0.9 },
} as const;

export const SHADOW = {
  sm: {
    shadowColor: "#241B2F",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  md: {
    shadowColor: "#241B2F",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 14,
    elevation: 3,
  },
  lg: {
    shadowColor: "#191221",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 22,
    elevation: 6,
  },
} as const;

export function useAppColors() {
  useColorScheme();
  return LIGHT_COLORS;
}
