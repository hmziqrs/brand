import { toHex } from "@hmziqrs/brand-core/color";
import { dark } from "@hmziqrs/brand-core/tokens";
import type { IconPalette, IconSurface } from "./types.ts";

export const iconPalette: IconPalette = {
  lightSurface: dark.foreground.hex,
  darkSurface: dark.background.hex,
  brand: dark.brand.hex,
  onBrand: dark.onBrand.hex,
  markSquare: dark.markSquare.hex,
  black: toHex([0, 0, 0]),
  white: toHex([1, 1, 1]),
};

export interface SurfaceColors {
  bg: string;
  fg: string;
  square: string;
  isDarkBg: boolean;
}

export function surfaceColors(surface: IconSurface): SurfaceColors {
  if (surface === "light-tile") {
    return {
      bg: iconPalette.lightSurface,
      fg: iconPalette.darkSurface,
      square: iconPalette.markSquare,
      isDarkBg: false,
    };
  }
  if (surface === "dark-tile") {
    return {
      bg: iconPalette.darkSurface,
      fg: iconPalette.lightSurface,
      square: iconPalette.markSquare,
      isDarkBg: true,
    };
  }
  if (surface === "brand") {
    return {
      bg: iconPalette.brand,
      fg: iconPalette.onBrand,
      square: iconPalette.onBrand,
      isDarkBg: false,
    };
  }
  return {
    bg: iconPalette.darkSurface,
    fg: iconPalette.lightSurface,
    square: iconPalette.markSquare,
    isDarkBg: true,
  };
}
