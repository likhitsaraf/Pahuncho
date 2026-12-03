// Gramin Go — Claymorphism design tokens. Light only for now.
import { useMemo } from "react";
import { Appearance, StyleSheet, useColorScheme } from "react-native";
import type { ImageStyle, TextStyle, ViewStyle } from "react-native";

// RN 0.88 strict TypeScript API no longer exports NamedStyles.
type NamedStyles<T> = { [P in keyof T]: ViewStyle | TextStyle | ImageStyle };

export type ColorScheme = "light" | "dark";

// Pahuncho palette — Stitch reference (cream + purple + orange) with the logo's orange.
const light = {
  surface: "#FFF8EC",
  onSurface: "#1F1630",
  surfaceSecondary: "#FFFFFF",
  onSurfaceSecondary: "#1F1630",
  surfaceTertiary: "#F3E8FF",
  onSurfaceTertiary: "#3B1A78",
  surfaceInverse: "#1F1630",
  onSurfaceInverse: "#FFFFFF",
  muted: "#756D80",

  brand: "#4A1D96",
  onBrand: "#FFFFFF",
  brandPrimary: "#4A1D96",
  onBrandPrimary: "#FFFFFF",
  brandSecondary: "#F26B0F",
  onBrandSecondary: "#FFFFFF",
  brandTertiary: "#FFE7D3",
  onBrandTertiary: "#A84300",

  accentMint: "#1FA971",
  onAccentMint: "#FFFFFF",

  success: "#1FA971",
  onSuccess: "#FFFFFF",
  warning: "#F5A524",
  onWarning: "#1F1630",
  error: "#D93636",
  onError: "#FFFFFF",
  info: "#4A1D96",
  onInfo: "#FFFFFF",

  border: "#EFE3CF",
  borderStrong: "#DCCDB4",
  divider: "#F1E7D6",

  clayHighlight: "#FFFFFF",
  clayShadow: "#C9BFAE",
  clayInset: "#F6EEDF",
  disabled: "#E9E3EE",
  onDisabled: "#9C94A6",
};

export type ThemeColors = typeof light;
export const defaultScheme = "light" satisfies ColorScheme;
export const themes: { light: ThemeColors; dark?: ThemeColors } = { light };

export function setColorScheme(scheme: ColorScheme | null) {
  Appearance.setColorScheme?.(scheme ?? "unspecified");
}
setColorScheme?.(themes.dark ? null : defaultScheme);

export function useTheme(): { scheme: ColorScheme; colors: ThemeColors } {
  const system = useColorScheme();
  const scheme: ColorScheme = system && themes[system] ? system : defaultScheme;
  return { scheme, colors: themes[scheme] ?? themes.light };
}

export function makeStyles<T extends NamedStyles<T> | NamedStyles<any>>(
  factory: (colors: ThemeColors) => T & NamedStyles<any>,
): () => T {
  return function useStyles(): T {
    const { colors } = useTheme();
    return useMemo(() => StyleSheet.create(factory(colors)), [colors]);
  };
}

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 40, xxxl: 56 };
export const radius = { sm: 12, md: 20, lg: 32, pill: 999 };
export const colors = light;

// Reusable claymorphism shadow presets
export const clayShadow = {
  soft: {
    shadowColor: "#4A3D2A",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 22,
    elevation: 8,
  },
  press: {
    shadowColor: "#4A3D2A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  raised: {
    shadowColor: "#241259",
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.22,
    shadowRadius: 26,
    elevation: 12,
  },
};

export const fonts = {
  display: "System",
  text: "System",
};
