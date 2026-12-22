import { Platform } from "react-native";

export const colors = {
  primary: "#FFB3B5",
  onPrimary: "#680018",
  primaryContainer: "#6D001A",
  onPrimaryContainer: "#FFFFFF",
  secondary: "#FFB3B5",
  onSecondary: "#522024",
  background: "#141314",
  onBackground: "#F4EFF0",
  surface: "#141314",
  surfaceContainerLowest: "#0F0E0F",
  surfaceContainerLow: "#1C1B1C",
  surfaceContainer: "#201F20",
  surfaceContainerHigh: "#2B292B",
  surfaceContainerHighest: "#363435",
  onSurface: "#F4EFF0",
  onSurfaceVariant: "#CAC5C6",
  outline: "#939091",
  outlineVariant: "#313031",
  ambientGlowTop: "rgba(109, 0, 26, 0.45)",
  ambientGlowMid: "rgba(56, 0, 13, 0.16)",
  ambientGlowEnd: "rgba(20, 19, 20, 0)",
  searchGlowTop: "rgba(109, 0, 26, 0.38)",
  searchGlowMid: "rgba(56, 0, 13, 0.14)",
  genreBurgundyMid: "#2B0810",
  activeResultStart: "rgba(109, 0, 26, 0.36)",
  activeResultEnd: "rgba(28, 27, 28, 0.96)",
  spotlightMid: "#3A000E",
  miniPlayerStart: "#340712",
} as const;

export const radii = {
  sm: 4,
  default: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const spacing = {
  gutterXs: 4,
  gutterSm: 8,
  gutterMd: 12,
  gutterLg: 16,
  gutterXl: 24,
  section: 28,
  pageMargin: 16,
} as const;

const sansFamily = Platform.select({
  ios: "System",
  android: "sans-serif",
  default: "System",
});

const monoFamily = Platform.select({
  ios: "Courier",
  android: "monospace",
  default: "monospace",
});

export const typography = {
  displayLgMobile: {
    fontFamily: sansFamily,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.4,
    fontWeight: "700" as const,
  },
  headlineLg: {
    fontFamily: sansFamily,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.3,
    fontWeight: "700" as const,
  },
  headlineMd: {
    fontFamily: sansFamily,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.2,
    fontWeight: "600" as const,
  },
  titleMd: {
    fontFamily: sansFamily,
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: -0.1,
    fontWeight: "600" as const,
  },
  titleSm: {
    fontFamily: sansFamily,
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0,
    fontWeight: "600" as const,
  },
  bodyMd: {
    fontFamily: sansFamily,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
    fontWeight: "400" as const,
  },
  bodySm: {
    fontFamily: sansFamily,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.1,
    fontWeight: "400" as const,
  },
  labelLg: {
    fontFamily: sansFamily,
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0.1,
    fontWeight: "600" as const,
  },
  labelSm: {
    fontFamily: sansFamily,
    fontSize: 12,
    lineHeight: 14,
    letterSpacing: 0.2,
    fontWeight: "600" as const,
  },
  monoSm: {
    fontFamily: monoFamily,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0,
    fontWeight: "400" as const,
  },
} as const;
