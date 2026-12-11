import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { packCore, serveRegistries, type PackedCore } from "./local-kit.ts";
import { REGISTRY_BASE } from "../registry-lib.ts";

const root = fileURLToPath(new URL("../..", import.meta.url));

const parsed = parseArgs({
  args: process.argv.slice(2),
  allowPositionals: true,
  options: {
    keep: { type: "boolean", default: false },
    static: { type: "boolean", default: false },
    core: { type: "string" },
  },
});
const kind = parsed.positionals[0];
if (kind !== "svelte" && kind !== "astro") {
  console.error("Usage: bun run check:fresh-copy <svelte|astro> [--keep] [--static] [--core <spec>]");
  process.exit(1);
}
const keep = parsed.values.keep;
const isStatic = parsed.values.static;

console.log("== Building the registries");
run("bun", [join(root, "scripts/generator/build-registries.ts")], root);

const forcedCore = parsed.values.core;
const packed: PackedCore | undefined = forcedCore ? undefined : packCore();
const coreSpec = forcedCore ?? packed?.spec ?? "";
const coreNote = forcedCore ? `forced to ${forcedCore}` : "this checkout, packed as publish would upload it";
const serverArgs = forcedCore ? [] : ["--without-core"];
console.log(`== @hmziqrs/brand-core: ${coreNote}`);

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
  run(
    "bun",
    [
      join(root, "scripts/generator/new-project.ts"),
      kind,
      dest,
      "--registry",
      registry,
      "--core",
      coreSpec,
      "--keep-failed",
      ...(isStatic ? ["--static"] : []),
    ],
    root,
  );
  console.log("== Building the copy (bun run build)");
  run("bun", ["run", "build"], dest);
  if (kind === "astro") {
    console.log("== Type-checking the copy (bun run typecheck)");
    run("bun", ["run", "typecheck"], dest);
  } else {
    console.log("== Type-checking the copy (bun run check)");
    run("bun", ["run", "check"], dest);
  }
  if (isStatic && !existsSync(join(dest, kind === "astro" ? "dist/index.html" : "build/index.html")))
    throw new Error("the static build wrote no index.html");
  console.log(`\ncheck:fresh-copy ${kind}: PASS`);
  console.log(
    `(registry served from the local dist/registries build; core: ${coreNote}; the live registry is ${REGISTRY_BASE}/r/${kind}/)`,
  );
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
