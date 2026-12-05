// `bun run check:fresh-copy <svelte|astro>`: runs new-project into a temp folder outside the repo, with registries served from
// a local `registry:build`, then builds it. Before core is on npm, core is packed locally (`bun pm pack`): the same tarball publish uploads.
// A release happens only when this passes.

import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { isCoreOnNpm, packCore, serveRegistries, type PackedCore } from "./local-kit.ts";
import { readJson, REGISTRY_BASE } from "../registry-lib.ts";

const root = fileURLToPath(new URL("../..", import.meta.url));

const args = process.argv.slice(2);
const flag = (name: string): string | undefined => {
  const i = args.indexOf(`--${name}`);
  return i > -1 ? args[i + 1] : undefined;
};
const kind = args.find((a) => !a.startsWith("--"));
if (!["svelte", "astro"].includes(kind)) {
  console.error("Usage: bun run check:fresh-copy <svelte|astro> [--keep] [--static] [--core <spec>]");
  process.exit(1);
}
const keep = args.includes("--keep");
const isStatic = args.includes("--static");

console.log("== Building the registries");
run("bun", [join(root, "scripts/generator/build-registries.ts")], root);

const coreVersion: string = readJson<{ version: string }>(join(root, "packages/brand-core/package.json")).version;
let coreSpec: string | undefined = flag("core");
let coreNote: string;
let serverArgs: string[] = [];
let packed: PackedCore | undefined;
if (coreSpec) {
  coreNote = `forced to ${coreSpec}`;
} else if (isCoreOnNpm(coreVersion)) {
  coreSpec = `^${coreVersion}`;
  coreNote = `npm (@hmziq/brand-core@${coreVersion})`;
} else {
  packed = packCore();
  coreSpec = packed.spec;
  coreNote =
    coreVersion === "0.0.0"
      ? "0.0.0 is not on npm (never released); installing the local bun pm pack tarball — the same bytes publish would upload"
      : `${coreVersion} is not on npm yet; installing the local bun pm pack tarball — the same bytes publish would upload`;
  // Tarball is already in package.json when items install; the items' npm spec would send CLIs to npm for a missing version.
  serverArgs = ["--without-core"];
}
console.log(`== @hmziq/brand-core: ${coreNote}`);

// Served from a separate process: new-project's spawnSync would freeze a server in this one.
const server = await serveRegistries(serverArgs).catch((error) => {
  packed?.cleanup();
  throw error;
});
const registry = server.url;
console.log(`== Serving dist/registries at ${registry}`);

const workDir = mkdtempSync(join(tmpdir(), `brand-fresh-${kind}-`));
const dest = join(workDir, "app");
console.log(`== Fresh ${kind} copy at ${dest}`);
try {
  run("bun", [join(root, "scripts/generator/new-project.ts"), kind, dest, "--registry", registry, "--core", coreSpec, "--keep-failed", ...(isStatic ? ["--static"] : [])], root);
  console.log("== Building the copy (bun run build)");
  run("bun", ["run", "build"], dest);
  if (kind === "astro") {
    console.log("== Type-checking the copy (bun run typecheck)");
    run("bun", ["run", "typecheck"], dest);
  } else {
    console.log("== Type-checking the copy (bun run check)");
    run("bun", ["run", "check"], dest);
  }
  if (isStatic && !existsSync(join(dest, kind === "astro" ? "dist/index.html" : "build/index.html"))) throw new Error("the static build wrote no index.html");
  console.log(`\ncheck:fresh-copy ${kind}: PASS`);
  console.log(`(registry served from the local dist/registries build; core: ${coreNote}; the live registry is ${REGISTRY_BASE}/r/${kind}/)`);
  if (keep) console.log(`Kept ${dest} (--keep).`);
  else rmSync(workDir, { recursive: true, force: true });
} catch {
  console.error(`\ncheck:fresh-copy ${kind}: FAIL`);
  console.error(`The copy is kept at ${dest} for inspection.`);
  process.exitCode = 1;
} finally {
  server.kill();
  packed?.cleanup();
}

function run(command: string, argv: string[], cwd: string): void {
  const result = spawnSync(command, argv, { cwd, stdio: "inherit" });
  if (result.status !== 0) throw new Error(`\`${command} ${argv.join(" ")}\` failed in ${cwd}`);
}
