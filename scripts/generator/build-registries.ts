import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { readJson, serializeJson } from "../registry-lib.ts";

const root = fileURLToPath(new URL("../..", import.meta.url));
const outArg = process.argv.indexOf("--out");
const out = outArg > -1 ? resolveArg(outArg) : join(root, "dist/registries");
const onlyArg = process.argv.indexOf("--only");
const only = onlyArg > -1 ? process.argv[onlyArg + 1] : undefined;
if (only !== undefined && only !== "svelte" && only !== "astro") {
  console.error(`Invalid --only value: ${only} (expected svelte or astro)`);
  process.exit(1);
}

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

function resolveShadcnSvelte(svelteDir: string): string[] {
  const local = join(svelteDir, "node_modules/.bin/shadcn-svelte");
  if (existsSync(local)) return [local];
  const rootBin = join(root, "node_modules/.bin/shadcn-svelte");
  if (existsSync(rootBin)) return [rootBin];
  return ["bunx", "shadcn-svelte"];
}

async function buildSvelte(): Promise<void> {
  const svelteDir = join(root, "packages/brand-svelte");
  const svelteOut = join(out, "r/svelte");
  const bin = resolveShadcnSvelte(svelteDir);
  const proc = Bun.spawn([...bin, "registry", "build", "-o", svelteOut], {
    cwd: svelteDir,
    stdin: "inherit",
    stdout: "inherit",
    stderr: "inherit",
  });
  const code = await proc.exited;
  if (code !== 0) {
    console.error("shadcn-svelte registry build failed");
    process.exit(code);
  }
  mkdirSync(join(svelteOut, "styles/vega"), { recursive: true });
  cpSync(join(svelteOut, "index.json"), join(svelteOut, "styles/vega/index.json"));
  const files = readdirSync(svelteOut).filter((f) => f.endsWith(".json") && f !== "index.json");
  await Promise.all(
    files.map(async (name) => {
      const path = join(svelteOut, name);
      const text = await readFile(path, "utf8");
      if (!text.includes('"devDependencies"')) return;
      const item = JSON.parse(text) as { devDependencies?: Record<string, string> };
      if (!item.devDependencies) return;
      delete item.devDependencies;
      await writeFile(path, serializeJson(item));
    }),
  );
}

async function buildAstro(): Promise<number> {
  const astroOut = join(out, "r/astro");
  mkdirSync(astroOut, { recursive: true });
  const astroKit = join(root, "packages/brand-astro");
  const astroRegistry = readJson<{ items: AstroItem[] }>(join(astroKit, "registry.json"));
  const fileCache = new Map<string, Promise<string>>();
  const readCached = (relPath: string): Promise<string> => {
    let pending = fileCache.get(relPath);
    if (!pending) {
      pending = readFile(join(astroKit, relPath), "utf8");
      fileCache.set(relPath, pending);
    }
    return pending;
  };
  await Promise.all([
    ...astroRegistry.items.map(async (item) => {
      const files = await Promise.all(
        item.files.map(async (file) => ({ ...file, content: await readCached(file.path) })),
      );
      await writeFile(join(astroOut, `${item.name}.json`), serializeJson({ ...item, files }));
    }),
    writeFile(
      join(astroOut, "index.json"),
      serializeJson(
        astroRegistry.items.map((item) => ({
          name: item.name,
          title: item.title,
          type: item.type,
          dependencies: item.dependencies,
          registryDependencies: item.registryDependencies,
          relativeUrl: `${item.name}.json`,
        })),
      ),
    ),
  ]);
  return astroRegistry.items.length;
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const jobs: Promise<number | void>[] = [];
if (only !== "astro") jobs.push(buildSvelte());
const astroJob = only !== "svelte" ? buildAstro() : Promise.resolve(0);
jobs.push(astroJob);
const themeJob = writeFile(
  join(out, "theme.css"),
  ["palette.css", "system.css"].map((file) => readFileSync(join(root, "packages/brand-core", file), "utf8")).join("\n"),
);
jobs.push(themeJob);
await Promise.all(jobs);
const astroCount = await astroJob;

const coreVersion: string = readJson<{ version: string }>(join(root, "packages/brand-core/package.json")).version;
console.log(`Registries built into ${out}${only ? ` (${only})` : ""} (${astroCount} Astro items).`);
if (coreVersion === "0.0.0") {
  console.log(
    "Note: @hmziqrs/brand-core is still 0.0.0 (unreleased), so the registries' core dependency points nowhere yet. Bump and publish core, re-run `bun run registry:generate && bun run registry:build`, then deploy.",
  );
}
