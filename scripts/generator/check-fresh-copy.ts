import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { packLocalKit, serveRegistries, type PackedCore } from "./local-kit.ts";
import { checkHtml } from "../../packages/brand-check/src/engine.ts";
import { REGISTRY_BASE } from "../registry-lib.ts";
import { textDirection } from "../../packages/brand-core/src/i18n/locale.ts";

const root = fileURLToPath(new URL("../..", import.meta.url));

const parsed = parseArgs({
  args: process.argv.slice(2),
  allowPositionals: true,
  options: {
    keep: { type: "boolean", default: false },
    core: { type: "string" },
  },
});
const kind = parsed.positionals[0];
if (kind !== "svelte" && kind !== "astro") {
  console.error("Usage: bun run check:fresh-copy <svelte|astro> [--keep] [--core <spec>]");
  process.exit(1);
}
const keep = parsed.values.keep;

console.log(`== Building the ${kind} registry and packing local kit`);
const forcedCore = parsed.values.core;
const registryProc = Bun.spawn(["bun", join(root, "scripts/generator/build-registries.ts"), "--only", kind], {
  cwd: root,
  stdin: "inherit",
  stdout: "inherit",
  stderr: "inherit",
});
const packedKitPromise = forcedCore ? Promise.resolve(undefined) : packLocalKit();
const [registryCode, packedKit] = await Promise.all([registryProc.exited, packedKitPromise]);
if (registryCode !== 0) {
  packedKit?.core.cleanup();
  packedKit?.textures.cleanup();
  packedKit?.check.cleanup();
  throw new Error(`\`build-registries.ts --only ${kind}\` failed with exit ${registryCode}`);
}
const packed: PackedCore | undefined = packedKit?.core;
const packedTextures: PackedCore | undefined = packedKit?.textures;
const packedCheck: PackedCore | undefined = packedKit?.check;
const coreSpec = forcedCore ?? packed?.spec ?? "";
const texturesSpec = packedTextures?.spec;
const checkSpec = packedCheck?.spec;
const coreNote = forcedCore ? `forced to ${forcedCore}` : "this checkout, packed as publish would upload it";
const serverArgs = forcedCore ? [] : ["--without-core"];
console.log(`== @hmziqrs/brand-core: ${coreNote}`);

const server = await serveRegistries(serverArgs).catch((error) => {
  packed?.cleanup();
  packedTextures?.cleanup();
  packedCheck?.cleanup();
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
      ...(texturesSpec ? ["--textures", texturesSpec] : []),
      ...(checkSpec ? ["--check", checkSpec] : []),
      "--keep-failed",
      "--url",
      "https://fresh-copy.test",
    ],
    root,
  );
  console.log("== Building the copy (bun run build)");
  run("bun", ["run", "build"], dest);
  const typecheckCmd = kind === "astro" ? ["run", "typecheck"] : ["run", "check"];
  console.log(`== Type-checking the copy (bun ${typecheckCmd.join(" ")}) and verifying output`);
  const outDir = join(dest, kind === "astro" ? "dist" : "build");
  const typecheckProc = Bun.spawn(["bun", ...typecheckCmd], {
    cwd: dest,
    stdin: "inherit",
    stdout: "inherit",
    stderr: "inherit",
  });
  checkLocales(outDir);
  checkGeneratedCopy(dest, kind);
  const [, typecheckCode] = await Promise.all([checkLinkSlashes(outDir), typecheckProc.exited]);
  if (typecheckCode !== 0) throw new Error(`\`bun ${typecheckCmd.join(" ")}\` failed in ${dest}`);
  console.log(`\ncheck:fresh-copy ${kind}: PASS`);
  console.log(
    `(registry served from the local dist/registries build; core: ${coreNote}; the live registry is ${REGISTRY_BASE}/r/${kind}/)`,
  );
  if (keep) console.log(`Kept ${dest} (--keep).`);
  else rmSync(workDir, { recursive: true, force: true });
} catch (error) {
  console.error(`\ncheck:fresh-copy ${kind}: FAIL: ${error instanceof Error ? error.message : String(error)}`);
  console.error(`The copy is kept at ${dest} for inspection.`);
  process.exitCode = 1;
} finally {
  server.kill();
  packed?.cleanup();
  packedTextures?.cleanup();
  packedCheck?.cleanup();
}

function checkGeneratedCopy(copy: string, copyKind: string): void {
  const out = join(copy, copyKind === "astro" ? "dist" : "build");
  const requiredHere = ["cloudflare.config.ts"];
  const requiredOut = [
    "_headers",
    "_redirects",
    "404.html",
    join("about", "index.html"),
    "sitemap-index.xml",
    "sitemap-0.xml",
    "feed.xml",
    "llms.txt",
    "index.md",
  ];
  for (const file of requiredHere)
    if (!existsSync(join(copy, file))) throw new Error(`generated copy is missing ${file}`);
  for (const file of requiredOut)
    if (!existsSync(join(out, file)))
      throw new Error(`generated copy is missing ${join(copyKind === "astro" ? "dist" : "build", file)}`);
  checkIcons(out);
  checkTrailingSlash(copy, copyKind);
  checkPackage(copy);
  checkBunfig(copy);
  for (const file of collectHtml(out)) {
    const html = readFileSync(file, "utf8");
    for (const tag of html.match(/<link\b[^>]*>/g) ?? [])
      if (tag.includes('rel="canonical"') && tag.includes("example.com"))
        throw new Error(`canonical in ${file} points at example.com: ${tag}`);
  }
  console.log(
    "== Generated copy has Workers config, headers, redirects and infra endpoints, with no example.com canonicals",
  );
}

function checkPackage(copy: string): void {
  const pkg = JSON.parse(readFileSync(join(copy, "package.json"), "utf8")) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
    overrides?: Record<string, string>;
    patchedDependencies?: Record<string, string>;
  };
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  if (!("cf" in deps)) throw new Error("generated copy package.json has no cf dependency");
  if ("@astrojs/node" in deps || "@sveltejs/adapter-bun" in deps)
    throw new Error("generated copy still depends on a server adapter (@astrojs/node or @sveltejs/adapter-bun)");
  const tsOverride = pkg.overrides?.typescript;
  if (!tsOverride?.startsWith("npm:tsrs@"))
    throw new Error(
      `generated copy package.json overrides.typescript is ${tsOverride ?? "missing"}, expected npm:tsrs@`,
    );
}

function checkBunfig(copy: string): void {
  const bunfigPath = join(copy, "bunfig.toml");
  if (!existsSync(bunfigPath)) throw new Error("generated copy is missing bunfig.toml");
  const bunfig = readFileSync(bunfigPath, "utf8");
  if (!/^\[fmt\]\s*$/m.test(bunfig)) throw new Error("generated copy bunfig.toml is missing [fmt]");
  if (!/^\[lint\]\s*$/m.test(bunfig)) throw new Error("generated copy bunfig.toml is missing [lint]");
}

function checkTrailingSlash(copy: string, copyKind: string): void {
  const [site, served] = (
    copyKind === "astro" ? ["src/site.ts", "astro.config.ts"] : ["src/lib/site.ts", "src/routes/+layout.ts"]
  ).map((file) => {
    const value = /\btrailingSlash\s*[:=]\s*["']([^"']+)["']/.exec(readFileSync(join(copy, file), "utf8"))?.[1];
    if (value === undefined) throw new Error(`${file} sets no trailingSlash`);
    return { file, value };
  });
  if (site?.value !== served?.value)
    throw new Error(
      `trailingSlash is "${site?.value}" in ${site?.file} and "${served?.value}" in ${served?.file}; links would redirect`,
    );
}

async function checkLinkSlashes(out: string): Promise<void> {
  const findings = await checkHtml(out, { rules: ["link-slash"], cwd: out });
  if (findings.length > 0)
    throw new Error(
      [
        `${findings.length} links do not match the trailing slash of the page they open:`,
        ...findings.slice(0, 20).map((finding) => `  ${finding.file}:${finding.line} ${finding.snippet}`),
      ].join("\n"),
    );
  console.log("== Every link matches the trailing slash of the page it opens");
}

function checkIcons(out: string): void {
  const manifest = readFileSync(join(out, "site.webmanifest"), "utf8");
  if (/paperplane/i.test(manifest)) throw new Error("generated copy still ships the Paperplane icons");
}

function collectHtml(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    return statSync(path).isDirectory() ? collectHtml(path) : path.endsWith(".html") ? [path] : [];
  });
}

function checkLocales(out: string): void {
  const settings = JSON.parse(readFileSync(join(dest, "project.inlang/settings.json"), "utf8")) as {
    baseLocale: string;
    locales: string[];
  };
  const pages = settings.locales.map((locale) => {
    const page =
      locale === settings.baseLocale
        ? "index.html"
        : [`${locale}/index.html`, `${locale}.html`].find((file) => existsSync(join(out, file)));
    if (page === undefined || !existsSync(join(out, page)))
      throw new Error(`the static build wrote no ${locale} home page`);
    const html = readFileSync(join(out, page), "utf8").match(/<html[^>]*>/)?.[0] ?? "";
    const dir = textDirection(locale);
    if (!html.includes(`lang="${locale}"`) || !html.includes(`dir="${dir}"`))
      throw new Error(`${page} opens with ${html || "no <html>"}, not lang="${locale}" dir="${dir}"`);
    if (locale !== settings.baseLocale) {
      const inner = [`${locale}/about/index.html`, `${locale}/about.html`].find((file) => existsSync(join(out, file)));
      if (inner === undefined) throw new Error(`the static build wrote no ${locale} /about page`);
    }
    return page;
  });
  console.log(`== Static build has ${pages.join(", ")} with the right lang and dir`);
}

function run(command: string, argv: string[], cwd: string): void {
  const result = Bun.spawnSync([command, ...argv], {
    cwd,
    stdin: "inherit",
    stdout: "inherit",
    stderr: "inherit",
  });
  if (result.exitCode !== 0) throw new Error(`\`${command} ${argv.join(" ")}\` failed in ${cwd}`);
}
