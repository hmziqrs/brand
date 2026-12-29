import type { AstroComponentFactory } from "astro/runtime/server/index.js";

export const demoSources = import.meta.glob("../../demos/**/*.{astro,svelte}", {
  query: "?raw",
  import: "default",
}) as Record<string, () => Promise<string>>;

export const astroDemos = import.meta.glob(["../../demos/**/*.astro", "!../../demos/*/islands.astro"]) as Record<
  string,
  () => Promise<{ default: AstroComponentFactory }>
>;

export const demoIslands = import.meta.glob("../../demos/*/islands.astro") as Record<
  string,
  () => Promise<{ default: AstroComponentFactory }>
>;
