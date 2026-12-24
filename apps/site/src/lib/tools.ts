import type { TweaksConfig } from "@hmziqrs/brand-core/tweaks";

export const tools = [
  {
    slug: "logo-tweaker",
    name: "Logo tweaker",
    tab: "Logo",
    line: "Set the logo's letters, square, material and motion.",
  },
  {
    slug: "shader-studio",
    name: "Shader studio",
    tab: "Shaders",
    line: "Mix two materials, color them and save a picture.",
  },
  {
    slug: "ring-tweaker",
    name: "Ring tweaker",
    tab: "Rings",
    line: "Choose how the brand rings move, and how fast.",
  },
  {
    slug: "lattice-tweaker",
    name: "Lattice tweaker",
    tab: "Lattice",
    line: "Change the atoms, bonds and turning of the 3D lattice.",
  },
  {
    slug: "carbon-tweaker",
    name: "Carbon tweaker",
    tab: "Carbon",
    line: "Tune the woven carbon and see it on a mark.",
  },
  {
    slug: "tweaks-panel",
    name: "Settings panel",
    tab: "Settings",
    line: "Give your visitors a settings panel, built from a short config.",
  },
  {
    slug: "material-text-tweaker",
    name: "Text tweaker",
    tab: "Text",
    line: "Preview any words in one of the kit's materials.",
  },
] as const;

export type ToolSlug = (typeof tools)[number]["slug"];

export const toolsCopy = {
  indexTitle: "Brand kit tools",
  indexDescription:
    "Browser tools for the hmziq brand kit. Tune the logo, rings, lattice, shaders, carbon and material text, then export the result.",
  heading: "Tools",
  intro: "Change a piece of the kit in your browser, then take the settings to your own site.",
  switcher: "Tools",
  pageDescription: (line: string) => `${line} A browser tool for the hmziq brand kit.`,
} as const;

export const tweaksDemoConfig: TweaksConfig = {
  storageKey: "brand-tweaks-demo",
  defaults: { density: "comfortable", text: "normal", rings: 50, lines: true },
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
    {
      key: "text",
      kind: "segmented",
      label: "Text size",
      options: [
        { value: "small", label: "Small" },
        { value: "normal", label: "Normal" },
        { value: "large", label: "Large" },
      ],
    },
    { key: "rings", kind: "slider", label: "Ring strength", min: 0, max: 100, step: 5, applyTo: "--demo-rings" },
    { key: "lines", kind: "toggle", label: "Show descriptions" },
  ],
};

export const tweaksDemoRows = [
  { title: "Density", line: "Adds or removes space between these rows." },
  { title: "Text size", line: "Makes this list smaller or larger." },
  { title: "Ring strength", line: "Sets a CSS variable the rings read." },
] as const;
