import type { TweaksConfig } from "@hmziqrs/brand-core/tweaks";

export const tools = [
  {
    slug: "logo-tweaker",
    name: "LogoTweaker",
    line: "Set the logo mark, wordmark, material and motion, then export the result.",
  },
  {
    slug: "lattice-tweaker",
    name: "LatticeTweaker",
    line: "Tune the lattice scene's movement and export its settings.",
  },
  {
    slug: "ring-tweaker",
    name: "RingTweaker",
    line: "Tune the brand ring animation: direction, site, colors and motion.",
  },
  {
    slug: "shader-studio",
    name: "ShaderStudio",
    line: "Build a shader look from palettes and algorithms, then export it.",
  },
  { slug: "carbon-tweaker", name: "CarbonTweaker", line: "Tune the woven carbon texture on a mark, then export it." },
  {
    slug: "material-text-tweaker",
    name: "MaterialTextTweaker",
    line: "Pick a material and treatment for text, then export it.",
  },
  { slug: "tweaks-panel", name: "TweaksPanel", line: "The settings panel generated from a config object." },
] as const;

export type ToolSlug = (typeof tools)[number]["slug"];

export const toolsCopy = {
  indexTitle: "Brand kit tools",
  indexDescription:
    "Browser tools for the hmziq brand kit. Tune the logo, rings, lattice, shaders, carbon and material text, then export the result.",
  heading: "Tools",
  intro:
    "Tune the kit's logo, rings, lattice, shaders and materials in your browser, then export the result. The tweakers are not in the npm packages.",
  allTools: "All tools",
  pageDescription: (line: string) => `${line} A browser tool for the hmziq brand kit.`,
} as const;

export const tweaksDemoConfig: TweaksConfig = {
  fields: [
    {
      key: "density",
      kind: "segmented",
      label: "Density",
      options: [
        { value: "comfortable", label: "Comfortable" },
        { value: "compact", label: "Compact" },
      ],
    },
    { key: "glow", kind: "slider", label: "Glow", min: 0, max: 100, step: 5 },
    { key: "reduceMotion", kind: "toggle", label: "Reduce motion" },
  ],
};
