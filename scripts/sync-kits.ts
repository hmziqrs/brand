import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));

type SyncTarget = {
  name: string;
  kind: "astro" | "svelte";
  dir: string;
  bin: "astro" | "svelte-kit";
  stampFile: string;
  markers: readonly string[];
  inputs: readonly string[];
  routeDirs?: readonly string[];
};

const targets: readonly SyncTarget[] = [
  {
    name: "brand-astro",
    kind: "astro",
    dir: "packages/brand-astro",
    bin: "astro",
    stampFile: ".astro/.sync-hash",
    markers: [".astro/types.d.ts"],
    inputs: [
      "packages/brand-astro/package.json",
      "packages/brand-astro/astro.config.mjs",
      "packages/brand-astro/astro.config.ts",
      "packages/brand-astro/src/content.config.ts",
      "packages/brand-astro/src/content",
      "packages/brand-astro/dist/.source-hash",
      "packages/brand-core/dist/.source-hash",
    ],
  },
  {
    name: "site",
    kind: "astro",
    dir: "apps/site",
    bin: "astro",
    stampFile: ".astro/.sync-hash",
    markers: [".astro/types.d.ts"],
    inputs: [
      "apps/site/package.json",
      "apps/site/astro.config.ts",
      "apps/site/astro.config.mjs",
      "apps/site/src/site.ts",
      "apps/site/src/content.config.ts",
      "apps/site/src/content",
      "packages/brand-astro/dist/.source-hash",
      "packages/brand-core/dist/.source-hash",
    ],
  },
  {
    name: "astro-app",
    kind: "astro",
    dir: "boilerplates/astro-app",
    bin: "astro",
    stampFile: ".astro/.sync-hash",
    markers: [".astro/types.d.ts"],
    inputs: [
      "boilerplates/astro-app/package.json",
      "boilerplates/astro-app/astro.config.ts",
      "boilerplates/astro-app/astro.config.mjs",
      "boilerplates/astro-app/src/site.ts",
      "boilerplates/astro-app/src/content.config.ts",
      "boilerplates/astro-app/src/content",
      "packages/brand-astro/dist/.source-hash",
      "packages/brand-core/dist/.source-hash",
    ],
  },
  {
    name: "brand-svelte",
    kind: "svelte",
    dir: "packages/brand-svelte",
    bin: "svelte-kit",
    stampFile: ".svelte-kit/.sync-hash",
    markers: [".svelte-kit/generated", ".svelte-kit/types"],
    inputs: [
      "packages/brand-svelte/package.json",
      "packages/brand-svelte/svelte.config.js",
      "packages/brand-svelte/tsconfig.json",
      "packages/brand-svelte/vite.config.ts",
    ],
    routeDirs: ["packages/brand-svelte/src/routes", "packages/brand-svelte/src/params"],
  },
  {
    name: "svelte-app",
    kind: "svelte",
    dir: "boilerplates/svelte-app",
    bin: "svelte-kit",
    stampFile: ".svelte-kit/.sync-hash",
    markers: [".svelte-kit/generated", ".svelte-kit/types"],
    inputs: [
      "boilerplates/svelte-app/package.json",
      "boilerplates/svelte-app/svelte.config.js",
      "boilerplates/svelte-app/tsconfig.json",
      "boilerplates/svelte-app/vite.config.ts",
    ],
    routeDirs: ["boilerplates/svelte-app/src/routes", "boilerplates/svelte-app/src/params"],
  },
];

function walkSorted(dir: string, out: string[]): void {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walkSorted(full, out);
    else out.push(full);
  }
}

function targetHash(target: SyncTarget): string {
  const hash = createHash("sha256");
  const files: string[] = [];
  for (const input of target.inputs) {
    const full = join(root, input);
    const stat = statSync(full, { throwIfNoEntry: false });
    if (!stat) continue;
    if (stat.isDirectory()) walkSorted(full, files);
    else files.push(full);
  }
  const sortedFiles = files
    .map((file) => [relative(root, file).split(sep).join("/"), file] as const)
    .toSorted(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  for (const [label, file] of sortedFiles) {
    hash.update(label).update("\0").update(readFileSync(file)).update("\0");
  }
  if (target.routeDirs) {
    const routeFiles: string[] = [];
    for (const dir of target.routeDirs) walkSorted(join(root, dir), routeFiles);
    for (const file of routeFiles.map((entry) => relative(root, entry).split(sep).join("/")).toSorted()) {
      hash.update("route:").update(file).update("\0");
    }
  }
  return hash.digest("hex");
}

function resolveBin(target: SyncTarget): string[] {
  const pkgBin = join(root, target.dir, "node_modules/.bin", target.bin);
  if (existsSync(pkgBin)) return [pkgBin, "sync"];
  const rootBin = join(root, "node_modules/.bin", target.bin);
  if (existsSync(rootBin)) return [rootBin, "sync"];
  return ["bun", "run", target.bin, "sync"];
}

type SyncResult = { target: SyncTarget; code: number; stdout: string; stderr: string };

async function runSync(target: SyncTarget, force: boolean): Promise<SyncResult> {
  const dir = join(root, target.dir);
  const stampPath = join(dir, target.stampFile);
  const hash = targetHash(target);
  const ready = target.markers.every((marker) => existsSync(join(dir, marker)));
  if (!force && ready && existsSync(stampPath) && readFileSync(stampPath, "utf8").trim() === hash) {
    return { target, code: 0, stdout: "", stderr: "" };
  }
  const proc = Bun.spawn(resolveBin(target), { cwd: dir, stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  if (code === 0) {
    mkdirSync(dirname(stampPath), { recursive: true });
    writeFileSync(stampPath, `${hash}\n`);
  }
  return { target, code, stdout, stderr };
}

const args = process.argv.slice(2);
const force = args.includes("--force") || process.env.BRAND_NO_CACHE === "1";
const onlyArg = args.find((arg) => arg.startsWith("--only="))?.slice("--only=".length);
const selected = onlyArg ? targets.filter((target) => target.kind === onlyArg || target.name === onlyArg) : targets;

const results = await Promise.all(selected.map((target) => runSync(target, force)));
const failed = results.filter((result) => result.code !== 0);
for (const result of failed) {
  console.error(`Failed (exit ${result.code}): ${result.target.bin} sync in ${result.target.dir}`);
  if (result.stdout) process.stderr.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
}
process.exit(failed.length === 0 ? 0 : 1);
