export const palette = {
  background: "#090909",
  backgroundDeep: "#050505",
  surface: "#111111",
  surfaceRaised: "#161616",
  surfaceMuted: "#0D0D0D",
  border: "rgba(255,255,255,0.08)",
  borderStrong: "rgba(255,255,255,0.14)",
  accent: "#FACC15",
  accentBright: "#FDE047",
  accentDark: "#EAB308",
  accentWash: "rgba(250,204,21,0.08)",
  accentBorder: "rgba(250,204,21,0.24)",
  text: "#FAFAFA",
  textSecondary: "#A3A3A3",
  textMuted: "#737373",
  textFaint: "#525252",
  success: "#34D399",
  successWash: "rgba(52,211,153,0.10)",
  danger: "#F87171",
  dangerWash: "rgba(248,113,113,0.10)",
  info: "#38BDF8",
  infoWash: "rgba(56,189,248,0.10)",
  white: "#FFFFFF",
  black: "#050505",
} as const;

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const fonts = {
  regular: "PlusJakartaSans_400Regular",
  medium: "PlusJakartaSans_500Medium",
  semibold: "PlusJakartaSans_600SemiBold",
  bold: "PlusJakartaSans_700Bold",
  extraBold: "PlusJakartaSans_800ExtraBold",
} as const;

export const typography = {
  display: {
    fontFamily: fonts.medium,
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -1.1,
  },
  h1: {
    fontFamily: fonts.bold,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.7,
  },
  h2: {
    fontFamily: fonts.bold,
    fontSize: 19,
    lineHeight: 25,
    letterSpacing: -0.35,
  },
  title: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 21,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 21,
  },
  small: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 18,
  },
  label: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    lineHeight: 16,
  },
  caption: {
    fontFamily: fonts.semibold,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 1.2,
    textTransform: "uppercase" as const,
  },
  numeric: {
    fontFamily: fonts.medium,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.8,
    fontVariant: ["tabular-nums"] as const,
  },
} as const;

export const layout = {
  screenPadding: spacing.lg,
  maxContentWidth: 620,
  tabBarHeight: 62,
} as const;

export const shadows = {
  card: {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.28,
    shadowRadius: 24,
    elevation: 6,
  },
  accent: {
    shadowColor: palette.accent,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 8,
  },
} as const;

export const theme = {
  palette,
  spacing,
  radii,
  fonts,
  typography,
  layout,
  shadows,
} as const;

export type AppTheme = typeof theme;
