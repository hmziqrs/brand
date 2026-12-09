import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
  if (!value) {
    console.error("Missing value for --out");
    process.exit(1);
  }
  return value.startsWith("/") ? value : join(root, value);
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
mkdirSync(join(svelteOut, "styles/vega"), { recursive: true });
cpSync(join(svelteOut, "index.json"), join(svelteOut, "styles/vega/index.json"));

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

writeFileSync(
  join(out, "theme.css"),
  ["palette.css", "system.css"].map((file) => readFileSync(join(root, "packages/brand-core", file), "utf8")).join("\n"),
);

const coreVersion: string = readJson<{ version: string }>(join(root, "packages/brand-core/package.json")).version;
console.log(`Registries built into ${out} (${astroRegistry.items.length} Astro items).`);
if (coreVersion === "0.0.0") {
  console.log(
    "Note: @hmziqrs/brand-core is still 0.0.0 (unreleased), so the registries' core dependency points nowhere yet. Bump and publish core, re-run `bun run registry:generate && bun run registry:build`, then deploy.",
  );
}
