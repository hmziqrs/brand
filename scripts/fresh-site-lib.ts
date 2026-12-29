import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { BRAND_PACKS } from "../packages/brand-core/src/i18n/packs.ts";

export const root = fileURLToPath(new URL("..", import.meta.url));
export const packages = ["brand-core", "brand-textures", "brand-check", "brand-astro", "brand-svelte"] as const;
export type PackageName = (typeof packages)[number];
export type Manifest = {
  name: string;
  version: string;
  private?: boolean;
  exports?: Record<string, unknown>;
  workspaces?: string[] | { catalog?: Record<string, string> };
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
};
export type RunResult = { status: number | null; stdout: string; stderr: string };

export const packageManifest = (dir: string): Manifest =>
  JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) as Manifest;

let cachedRootCatalog: Record<string, string> | null | undefined;

export function resolveCatalogVersion(spec: string | undefined, pkgName: string): string | undefined {
  if (spec === undefined || !spec.startsWith("catalog:")) return spec;
  if (cachedRootCatalog === undefined) {
    const repo = packageManifest(root);
    cachedRootCatalog = Array.isArray(repo.workspaces) ? null : (repo.workspaces?.catalog ?? null);
  }
  return cachedRootCatalog?.[pkgName] ?? spec;
}

export function exec(command: string, args: string[], cwd: string): RunResult {
  const result = Bun.spawnSync([command, ...args], { cwd, stdout: "pipe", stderr: "pipe" });
  return { status: result.exitCode, stdout: result.stdout.toString(), stderr: result.stderr.toString() };
}

export interface FreshSite {
  temp: string;
  app: string;
  tarballs: Record<string, string>;
  run(command: string, args: string[], cwd?: string): string;
  exec(command: string, args: string[], cwd?: string): RunResult;
  write(path: string, text: string): void;
  fail(message?: string): never;
  done(): void;
}

export function* walk(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else yield path;
  }
}

function exportTargets(value: unknown, out: string[]): string[] {
  if (typeof value === "string") out.push(value);
  else if (value !== null && typeof value === "object")
    for (const nested of Object.values(value)) exportTargets(nested, out);
  return out;
}

export async function execAsync(command: string, args: string[], cwd: string): Promise<RunResult> {
  const proc = Bun.spawn([command, ...args], { cwd, stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr, status] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return { status, stdout, stderr };
}

async function runCheckedAsync(command: string, args: string[], cwd: string): Promise<string> {
  const result = await execAsync(command, args, cwd);
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} failed in ${cwd}:\n${result.stdout}${result.stderr}`);
  }
  return result.stdout;
}

async function inspectTarballAsync(
  name: PackageName,
  tarball: string,
  scratch: string,
  source: Manifest,
): Promise<void> {
  const extracted = join(scratch, "unpacked", name);
  mkdirSync(extracted, { recursive: true });
  const untar = await execAsync("tar", ["-xzf", tarball, "-C", extracted], scratch);
  if (untar.status !== 0) throw new Error(`Could not extract ${tarball}:\n${untar.stderr}`);
  const packed = packageManifest(join(extracted, "package"));
  if (packed.version !== source.version)
    throw new Error(`${packed.name} packs ${packed.version} but its manifest says ${source.version}.`);
  if (packed.private === true) throw new Error(`${packed.name} still packs "private": true.`);
  const serialized = JSON.stringify(packed);
  if (serialized.includes("workspace:"))
    throw new Error(`${packed.name} still packs a workspace: range:
${serialized.match(/"workspace:[^"]*"/g)?.join(", ")}`);
  if (serialized.includes("catalog:"))
    throw new Error(`${packed.name} still packs a catalog: range:
${serialized.match(/"catalog:[^"]*"/g)?.join(", ")}`);
  const files = new Set(
    [...walk(join(extracted, "package"))].map((file) =>
      relative(join(extracted, "package"), file).split("\\").join("/"),
    ),
  );
  for (const leak of ["dist/.source-hash", "dist/.source-stat"]) {
    if (files.has(leak)) throw new Error(`${packed.name} leaks build stamp ${leak} into its tarball.`);
  }
  for (const target of exportTargets(packed.exports, [])) {
    const path = target.replace(/^\.\//, "");
    const star = path.indexOf("*");
    const present = star === -1 ? files.has(path) : [...files].some((file) => file.startsWith(path.slice(0, star)));
    if (!present) throw new Error(`${packed.name} exports ${target} but the tarball has no such file.`);
  }
}

async function packSinglePackage(name: PackageName, dir: string): Promise<[string, string]> {
  const source = join(root, "packages", name);
  const stageDir = join(dir, ".stage", name);
  mkdirSync(stageDir, { recursive: true });
  const packAndInspect = async (): Promise<string> => {
    await runCheckedAsync("bun", ["pm", "pack", "--ignore-scripts", "--destination", stageDir], source);
    const made = readdirSync(stageDir).find((file) => file.endsWith(".tgz"));
    if (made === undefined) throw new Error(`bun pm pack wrote no tarball for ${name}`);
    const tarball = join(stageDir, made);
    await inspectTarballAsync(name, tarball, dir, packageManifest(source));
    return tarball;
  };
  const [, tarball] = await Promise.all([
    name === "brand-svelte" ? runCheckedAsync("bun", ["run", "publint"], source) : Promise.resolve(""),
    packAndInspect(),
  ]);
  return [packageManifest(source).name, `file:${tarball}`];
}

export async function packPackagesAsync(dir: string): Promise<Record<string, string>> {
  mkdirSync(dir, { recursive: true });
  const entries = await Promise.all(packages.map((name) => packSinglePackage(name, dir)));
  const tarballs = Object.fromEntries(entries);
  writeFileSync(join(dir, "tarballs.json"), JSON.stringify(tarballs));
  return tarballs;
}

export function readPackedTarballs(dir: string): Record<string, string> {
  return JSON.parse(readFileSync(join(dir, "tarballs.json"), "utf8")) as Record<string, string>;
}

export function packPackages(
  dir: string,
  run: (command: string, args: string[], cwd: string) => string,
  fail: (message: string) => never,
): Record<string, string> {
  if (process.env.BRAND_ALREADY_BUILT !== "1") {
    run("bun", [join(root, "scripts/ensure-built.ts")], root);
  }
  mkdirSync(dir, { recursive: true });
  const result = Bun.spawnSync([process.execPath, fileURLToPath(import.meta.url), "--pack", dir], {
    cwd: root,
    stdout: "pipe",
    stderr: "pipe",
  });
  if (result.exitCode !== 0) {
    return fail(result.stderr.toString().trim() || result.stdout.toString().trim() || "packPackages failed");
  }
  return readPackedTarballs(dir);
}

if (import.meta.main && process.argv[2] === "--pack") {
  const targetDir = process.argv[3];
  if (targetDir === undefined) {
    console.error("Missing destination directory for --pack");
    process.exit(1);
  }
  try {
    await packPackagesAsync(targetDir);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

export const FRESH_PACKS = BRAND_PACKS;

export function freshInlangSettings(packs: readonly string[] = FRESH_PACKS): string {
  return `${JSON.stringify(
    {
      $schema: "https://inlang.com/schema/project-settings",
      baseLocale: "en",
      locales: ["en"],
      modules: ["./node_modules/@hmziqrs/brand-core/dist/inlang-plugin.js"],
      "plugin.inlang.messageFormat": {
        pathPattern: [
          ...packs.map((pack) => `./node_modules/@hmziqrs/brand-core/messages/${pack}/{locale}.json`),
          "./messages/{locale}.json",
        ],
      },
    },
    null,
    2,
  )}\n`;
}

function freshSiteManifest(name: string, tarballs: Record<string, string>): Record<string, unknown> {
  const repo = packageManifest(root);
  const astroKit = packageManifest(join(root, "packages/brand-astro"));
  const pin = (dep: string): string =>
    resolveCatalogVersion(astroKit.devDependencies?.[dep] ?? astroKit.peerDependencies?.[dep], dep) ?? "latest";
  const rootPin = (dep: string): string => {
    const version = repo.devDependencies?.[dep];
    return version !== undefined ? (resolveCatalogVersion(version, dep) ?? version) : pin(dep);
  };
  return {
    name,
    private: true,
    type: "module",
    scripts: { build: "astro build" },
    imports: { "#brand/*": "@hmziqrs/brand-astro/*" },
    dependencies: {
      "@hmziqrs/brand-astro": tarballs["@hmziqrs/brand-astro"],
      "@hmziqrs/brand-check": tarballs["@hmziqrs/brand-check"],
      "@hmziqrs/brand-core": tarballs["@hmziqrs/brand-core"],
      astro: pin("astro"),
      tailwindcss: pin("tailwindcss"),
      "@tailwindcss/vite": pin("@tailwindcss/vite"),
      "@inlang/paraglide-js": rootPin("@inlang/paraglide-js"),
      "@inlang/plugin-message-format": rootPin("@inlang/plugin-message-format"),
    },
    overrides: {
      "@hmziqrs/brand-core": tarballs["@hmziqrs/brand-core"],
      "@hmziqrs/brand-check": tarballs["@hmziqrs/brand-check"],
    },
  };
}

export function installFreshBase(
  dir: string,
  tarballs: Record<string, string>,
  run: (command: string, args: string[], cwd: string) => string,
): string {
  const baseDir = join(dir, "fresh-base");
  mkdirSync(baseDir, { recursive: true });
  writeFileSync(
    join(baseDir, "package.json"),
    JSON.stringify(freshSiteManifest("brand-fresh-base", tarballs), null, 2),
  );
  run("bun", ["install"], baseDir);
  return join(baseDir, "node_modules");
}

export function cloneOrCopyDir(source: string, dest: string): void {
  const attempts =
    process.platform === "darwin"
      ? [["-Rc", source, dest]]
      : [
          ["-a", "--reflink=always", source, dest],
          ["-al", source, dest],
        ];
  for (const args of attempts) {
    const result = Bun.spawnSync(["cp", ...args], { stdout: "ignore", stderr: "ignore" });
    if (result.exitCode === 0) return;
    rmSync(dest, { recursive: true, force: true });
  }
  cpSync(source, dest, { recursive: true, verbatimSymlinks: true });
}

export function freshSite(options: { prefix: string; name: string; keep: boolean }): FreshSite {
  const { keep } = options;
  let temp = "";
  const fail = (message?: string): never => {
    if (message) console.error(message);
    if (temp) console.error(keep ? `Temp project kept at ${temp}` : `Rerun with --keep to look at the temp project.`);
    if (temp && !keep) rmSync(temp, { recursive: true, force: true });
    process.exit(1);
  };
  const run = (command: string, args: string[], cwd: string = app): string => {
    const result = exec(command, args, cwd);
    if (result.status !== 0) {
      console.error(`${command} ${args.join(" ")} failed in ${cwd}:\n${result.stdout}${result.stderr}`);
      fail();
    }
    return result.stdout;
  };

  temp = mkdtempSync(join(tmpdir(), options.prefix));
  const app = join(temp, "site");
  mkdirSync(join(app, "src/pages"), { recursive: true });

  const packed = process.env.BRAND_TARBALLS;
  const tarballs = packed ? readPackedTarballs(packed) : packPackages(join(temp, "tarballs"), run, fail);

  const write = (path: string, text: string) => {
    mkdirSync(dirname(join(app, path)), { recursive: true });
    writeFileSync(join(app, path), text);
  };
  write("package.json", JSON.stringify(freshSiteManifest(options.name, tarballs), null, 2));
  write("src/styles/global.css", `@import "tailwindcss";\n@import "#brand/styles/index.css";\n`);
  write("project.inlang/settings.json", freshInlangSettings());
  write("messages/en.json", `{ "$schema": "https://inlang.com/schema/inlang-message-format" }\n`);

  console.log(`Fresh package site at ${temp}`);
  const sharedNodeModules = process.env.BRAND_FRESH_NODE_MODULES;
  if (sharedNodeModules && existsSync(sharedNodeModules)) {
    cloneOrCopyDir(sharedNodeModules, join(app, "node_modules"));
  } else {
    run("bun", ["install"], app);
  }

  return {
    temp,
    app,
    tarballs,
    run,
    exec: (command, args, cwd = app) => exec(command, args, cwd),
    write,
    fail,
    done: () => {
      if (!keep) rmSync(temp, { recursive: true, force: true });
    },
  };
}

export function assertInstalled(dir: string, names: readonly string[], fail: (message: string) => never): void {
  for (const name of names) {
    const path = join(dir, "node_modules", ...name.split("/"));
    if (!existsSync(path)) fail(`${name} is not installed in ${dir}.`);
    if (lstatSync(path).isSymbolicLink()) fail(`${name} in ${dir} is a workspace symlink, not a packed tarball.`);
  }
}
