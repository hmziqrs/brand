import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "./packages/brand-check/index.ts";

const root = fileURLToPath(new URL(".", import.meta.url));

const kit = [
  "packages/brand-core/src",
  "packages/brand-astro/src",
  "boilerplates/astro-app/src",
  "packages/brand-svelte/src/lib",
  "boilerplates/svelte-app/src",
  "apps/site/src",
];
const coreFiles: string[] = readdirSync(join(root, "packages/brand-core"));
const coreCss = coreFiles.filter((name) => name.endsWith(".css")).map((name) => `packages/brand-core/${name}`);
const assetNames: string[] = readdirSync(join(root, "assets"));
const assetSources = assetNames.map((name) => `assets/${name}/source`).filter((path) => existsSync(join(root, path)));

const astroSheet = "boilerplates/astro-app/src/styles/app.css";
const svelteSheets = [
  "packages/brand-svelte/src/lib/styles/kit.css",
  "packages/brand-core/theme.css",
  "packages/brand-core/system.css",
  "packages/brand-core/palette.css",
];

const defines = [
  "packages/brand-core",
  "packages/brand-astro/src",
  "packages/brand-svelte/src",
  "boilerplates/astro-app/src",
  "boilerplates/svelte-app/src",
  "apps/site/src",
];
const astroDefines = ["packages/brand-core", "packages/brand-astro/src", "boilerplates/astro-app/src"];
const siteDefines = [...astroDefines, "apps/site/src"];
const svelteDefines = ["packages/brand-core", "packages/brand-svelte/src", "boilerplates/svelte-app/src"];

const stock = [
  "packages/brand-astro/src/starwind/**",
  "packages/brand-svelte/src/lib/ui/**",
  "!packages/brand-svelte/src/lib/ui/combobox/**",
];
const stockWithoutStories = [...stock, "!packages/brand-svelte/src/lib/ui/**/*.stories.svelte"];

const ditherName = "packages/brand-core/src/motion/dither-name.ts";
const materialTextCss = "packages/brand-core/material-text.css";
const drawings = [
  "packages/brand-core/src/logo.ts",
  ditherName,
  materialTextCss,
  "apps/site/src/components/slop-page.astro",
];

const coreDrawings = ["packages/brand-core/book.css"];
const fixtures = "scripts/examples/**";

export const neutral = ["packages/brand-svelte/src/lib/tweakers/legacy-keys.ts"];

export default defineConfig({
  scopes: [
    {
      name: "colors",
      paths: [
        ...kit,
        ...coreCss.filter(
          (path) =>
            ![
              "packages/brand-core/theme.css",
              "packages/brand-core/system.css",
              "packages/brand-core/palette.css",
            ].includes(path),
        ),
      ],
      rules: ["colors"],
      exempt: {
        colors: [...stockWithoutStories, ...drawings.filter((path) => path !== materialTextCss), ...coreDrawings],
      },
    },
    {
      name: "motion",
      paths: ["packages/brand-core", ...kit.filter((path) => path !== "packages/brand-core/src")],
      rules: ["motion"],
    },
    {
      name: "labels",
      paths: [...kit, ...coreCss],
      rules: ["labels"],
    },
    {
      name: "scale",
      paths: [...kit, ...coreCss],
      rules: ["scale", "scale-names"],
      exempt: {
        scale: drawings.filter((path) => path !== ditherName),
        "scale-names": stockWithoutStories,
      },
    },
    {
      name: "classes-astro-kit",
      paths: ["packages/brand-astro/src"],
      stylesheet: astroSheet,
      defines: astroDefines,
      rules: ["classes"],
    },
    {
      name: "classes-astro-app",
      paths: ["boilerplates/astro-app/src"],
      stylesheet: astroSheet,
      defines: astroDefines,
      rules: ["classes"],
    },
    {
      name: "classes-site",
      paths: ["apps/site/src"],
      stylesheet: "apps/site/src/styles/app.css",
      defines: siteDefines,
      rules: ["classes"],
    },
    {
      name: "classes-svelte-kit",
      paths: ["packages/brand-svelte/src/lib"],
      stylesheet: svelteSheets,
      defines: svelteDefines,
      rules: ["classes"],
    },
    {
      name: "classes-svelte-app",
      paths: ["boilerplates/svelte-app/src"],
      stylesheet: svelteSheets,
      defines: svelteDefines,
      rules: ["classes"],
    },
    {
      name: "classes-core-astro",
      paths: ["packages/brand-core/src"],
      stylesheet: astroSheet,
      defines,
      rules: ["classes"],
    },
    {
      name: "classes-core-svelte",
      paths: ["packages/brand-core/src"],
      stylesheet: svelteSheets,
      defines,
      rules: ["classes"],
    },
    {
      name: "comments",
      paths: ["packages", "scripts", "boilerplates", "apps", ...assetSources],
      rules: ["suppressions"],
      enable: ["comments"],
      exempt: {
        comments: [fixtures],
        suppressions: [fixtures],
      },
    },
    { name: "html-site", paths: [], html: "apps/site/dist", rules: ["above-h1", "labels"] },
    { name: "html-astro-app", paths: [], html: "boilerplates/astro-app/dist/client", rules: ["above-h1", "labels"] },
  ],
});
