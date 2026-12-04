import type { MaterialTextLook } from "../material-text";
import type { ShaderRecipe } from "../shaders/catalog";

export type MaterialGridProps = {
  preset?: string;
  presetLight?: string;
  /** A moving material; off shows its still poster. */
  live?: boolean;
  /** How opaque the veil is in dark mode, 0–1. */
  veil?: number;
  veilLight?: number;
  /** The theme token the visited cells stain with, per mode. */
  stain?: string;
  stainLight?: string;
  /** Pixels. */
  cell?: number;
};

export type MaterialWashProps = {
  preset?: string;
};

export type MaterialTextProps = {
  time?: number;
  look?: Partial<MaterialTextLook>;
  paused?: boolean;
};

export type ShaderMaterialProps = {
  preset?: string;
  recipe?: ShaderRecipe;
  animated?: boolean;
  time?: number;
  output?: 0 | 1 | 2 | 3;
  quality?: number;
  compare?: number;
  controls?: boolean;
  rendering?: "image" | "live";
  poster?: string;
  posterSrcset?: string;
  sizes?: string;
  loading?: "eager" | "lazy";
  fetchpriority?: "high" | "low" | "auto";
  opacity?: number;
  transparent?: boolean;
  blend?: "normal" | "multiply" | "screen";
};

export type AboutEssayProps = {
  href?: string;
};

export type AccentTitleProps = {
  title: string;
  /** Must appear in the title. */
  accent?: string;
  /** The element: h1 for a page's title (the default), h2/h3 under it, p for a title that isn't a heading. */
  as?: "h1" | "h2" | "h3" | "p";
};

export type AppMockProps = {
  kind?: "phone" | "desktop" | "web" | "terminal";
  title?: string;
};

export type AppPageProps = {
  width?: "default" | "narrow";
};
