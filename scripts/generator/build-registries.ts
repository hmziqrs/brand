// Builds the Pages deploy from the two authoring registries (`bun run registry:build [--out dist/registries]`).
// Output: r/svelte (shadcn-svelte `registry build` plus styles/vega/index.json), r/astro (one JSON per item, content inlined), theme.css.
// Pages ships registries only once @hmziq/brand-core is released: 0.0.0 means never released, and item dependencies would point nowhere.

import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { readJson, writeJson } from "../registry-lib.ts";

const root = fileURLToPath(new URL("../..", import.meta.url));
const outArg = process.argv.indexOf("--out");
const out = outArg > -1 ? resolveArg(outArg) : join(root, "dist/registries");

type AstroItem = {
  name: string;
  title: string;
  type: string;
  dependencies: string[];
  registryDependencies: string[];
  files: { path: string }[];
};

function resolveArg(index: number): string {
  const value = process.argv[index + 1];
  return value?.startsWith("/") ? value : join(root, value);
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const svelteOut = join(out, "r/svelte");
const cli = spawnSync(
  "bunx",
  ["shadcn-svelte", "registry", "build", "-o", svelteOut],
  { cwd: join(root, "packages/brand-svelte"), stdio: "inherit" },
);
if (cli.status !== 0) {
  console.error("shadcn-svelte registry build failed");
  process.exit(cli.status ?? 1);
}
// shadcn-svelte CLI fetches `<registry>/styles/<style>/index.json` before every add; serve it under the style path too.
mkdirSync(join(svelteOut, "styles/vega"), { recursive: true });
cpSync(join(svelteOut, "index.json"), join(svelteOut, "styles/vega/index.json"));

// Injected devDependencies (storybook, …) are dropped: sites need `dependencies` only, not the authoring tools.
for (const name of readdirSync(svelteOut).filter((f) => f.endsWith(".json") && f !== "index.json")) {
  const item = readJson<{ devDependencies?: Record<string, string> }>(join(svelteOut, name));
  if (item.devDependencies) {
    delete item.devDependencies;
    writeJson(join(svelteOut, name), item);
  }
}

const astroOut = join(out, "r/astro");
mkdirSync(astroOut, { recursive: true });
const astroKit = join(root, "packages/brand-astro");
const astroRegistry = readJson<{ items: AstroItem[] }>(join(astroKit, "registry.json"));
for (const item of astroRegistry.items) {
  // `path` stays on every file: the shadcn CLI served-item schema requires it.
  const files = item.files.map((file) => ({ ...file, content: readFileSync(join(astroKit, file.path), "utf8") }));
  writeJson(join(astroOut, `${item.name}.json`), { ...item, files });
}
writeJson(
  join(astroOut, "index.json"),
  astroRegistry.items.map((item) => ({
    name: item.name,
    title: item.title,
    type: item.type,
    dependencies: item.dependencies,
    registryDependencies: item.registryDependencies,
    relativeUrl: `${item.name}.json`,
  })),
);

cpSync(join(root, "packages/brand-core/theme.css"), join(out, "theme.css"));

const coreVersion: string = readJson<{ version: string }>(join(root, "packages/brand-core/package.json")).version;
console.log(`Registries built into ${out} (${astroRegistry.items.length} Astro items).`);
if (coreVersion === "0.0.0") {
  console.log(
    "Note: @hmziq/brand-core is still 0.0.0 (unreleased), so the registries' core dependency points nowhere yet. Bump and publish core, re-run `bun run registry:generate && bun run registry:build`, then deploy.",
  );
}
