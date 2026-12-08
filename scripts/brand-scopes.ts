import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const root = fileURLToPath(new URL("..", import.meta.url));

const kit = ["packages/brand-core/src", "packages/brand-astro/src", "boilerplates/astro-app/src", "packages/brand-svelte/src/lib", "boilerplates/svelte-app/src", "apps/site/src"];
const coreCss = readdirSync(join(root, "packages/brand-core"))
  .filter((name) => name.endsWith(".css"))
  .map((name) => `packages/brand-core/${name}`);
const assetSources = readdirSync(join(root, "assets"))
  .map((name) => `assets/${name}/source`)
  .filter((path) => existsSync(join(root, path)));

export const roots = {
  kit,
  motion: ["packages/brand-core", ...kit.filter((path) => path !== "packages/brand-core/src")],
  scale: [...kit, ...coreCss],
  labels: [...kit, ...coreCss],
  colors: [...kit, ...coreCss.filter((path) => !["packages/brand-core/theme.css", "packages/brand-core/system.css", "packages/brand-core/palette.css"].includes(path))],
  comments: ["packages", "scripts", "boilerplates", "apps", ...assetSources],
};

const astroSheet = "boilerplates/astro-app/src/styles/app.css";
const svelteSheets = ["packages/brand-svelte/src/lib/styles/kit.css", "packages/brand-core/theme.css", "packages/brand-core/system.css", "packages/brand-core/palette.css"];

export const defines = ["packages/brand-core", "packages/brand-astro/src", "packages/brand-svelte/src", "boilerplates/astro-app/src", "boilerplates/svelte-app/src", "apps/site/src"];
const astroDefines = ["packages/brand-core", "packages/brand-astro/src", "boilerplates/astro-app/src"];
const siteDefines = [...astroDefines, "apps/site/src"];
const svelteDefines = ["packages/brand-core", "packages/brand-svelte/src", "boilerplates/svelte-app/src"];

export const classScans: [string, string | string[], string[]][] = [
  ["packages/brand-astro/src", astroSheet, astroDefines],
  ["boilerplates/astro-app/src", astroSheet, astroDefines],
  ["apps/site/src", "apps/site/src/styles/app.css", siteDefines],
  ["packages/brand-svelte/src/lib", svelteSheets, svelteDefines],
  ["boilerplates/svelte-app/src", svelteSheets, svelteDefines],
  ["packages/brand-core/src", astroSheet, defines],
  ["packages/brand-core/src", svelteSheets, defines],
];

export const stock = ["packages/brand-astro/src/starwind/**", "packages/brand-svelte/src/lib/ui/**", "!packages/brand-svelte/src/lib/ui/combobox/**"];

const ditherName = "packages/brand-core/src/motion/dither-name.ts";
export const drawings = [
  "packages/brand-core/src/logo.ts",
  ditherName,
  "packages/brand-core/material-text.css",
  "apps/site/src/components/own-page.astro",
  "apps/site/src/components/slop-page.astro",
  "apps/site/src/components/og-card.astro",
];

export const generated = [
  "packages/brand-core/shader-posters-lazy.js",
  "boilerplates/astro-app/src/components/kit/changelog-data.ts",
  "packages/brand-svelte/src/lib/blocks/content/stories-data-changelog.ts",
];

export const coreDrawings = ["packages/brand-core/book.css"];

const fixtures = "scripts/examples/**";

export const exempt = {
  colors: [...stock, ...drawings, ...coreDrawings],
  labels: stock,
  scale: drawings.filter((path) => path !== ditherName),
  scaleNames: [...stock, "!packages/brand-svelte/src/lib/ui/**/*.stories.svelte"],
  comments: [...generated, fixtures],
  suppressions: ["packages/brand-check/src/rules/suppressions.ts", fixtures],
  neutral: ["packages/brand-svelte/src/lib/tweakers/legacy-keys.ts"],
};

export const under = (dirs: readonly string[], file: string): boolean => dirs.some((dir) => file === dir || file.startsWith(`${dir}/`));
