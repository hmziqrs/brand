export type IconShape = "circle" | "rounded" | "square";

export type IconSurface =
  "light-tile" | "dark-tile" | "brand" | "copper-sweep" | "brushed-alloy" | "oxide-bloom" | "carbon-twill";

export type IconSource = "monogram" | "svg";

export type IconPngSize = 128 | 256 | 512 | 1024;

export interface IconConfig {
  source: IconSource;
  symbol: string;
  svgRaw: string;
  svgScale: number;
  shape: IconShape;
  surface: IconSurface;
  projectName: string;
}

export interface IconArtwork {
  viewBox: { minX: number; minY: number; width: number; height: number };
  body: string;
}

export interface IconPalette {
  lightSurface: string;
  darkSurface: string;
  brand: string;
  onBrand: string;
  markSquare: string;
  black: string;
  white: string;
}

export const MATERIAL_SURFACES = ["copper-sweep", "brushed-alloy", "oxide-bloom", "carbon-twill"] as const;

export type MaterialSurface = (typeof MATERIAL_SURFACES)[number];

export function isMaterialSurface(surface: IconSurface): surface is MaterialSurface {
  return (MATERIAL_SURFACES as readonly string[]).includes(surface);
}

export const defaultIconConfig: IconConfig = {
  source: "monogram",
  symbol: "Hq",
  svgRaw: "",
  svgScale: 0.66,
  shape: "circle",
  surface: "light-tile",
  projectName: "hmziq",
};
