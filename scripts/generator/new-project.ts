import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { basename, isAbsolute, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import {
  buildRegistries,
  isCoreOnNpm,
  packCheck,
  packCore,
  packTextures,
  serveRegistries,
  type PackedCore,
  type RegistryServer,
} from "./local-kit.ts";
import { hmziqSites } from "../../packages/brand-core/src/presets/hmziq.ts";
import { ICON_FILES } from "../../packages/brand-astro/integration/icons.ts";
import { readJson, REGISTRY_BASE } from "../registry-lib.ts";

const TRAILING_SLASH = "always";
const TEMPLATE_MATERIAL = "white-sweep";
const root = fileURLToPath(new URL("../..", import.meta.url));
const USAGE =
  'Usage: bun run new-project <svelte|astro> <folder> [--name "My site"] [--symbol Ms] [--material copper-sweep] [--description "What it is."] [--url https://example.org] [--domain example.org] [--worker my-site] [--redirects-file <path>] [--local] [--registry <base-url>] [--core <version-or-tarball>] [--textures <version-or-tarball>] [--check <version-or-tarball>] [--no-install] [--keep-failed]';

type WorkspaceCatalogs = {
  catalog?: Record<string, string>;
  catalogs?: Record<string, Record<string, string>>;
};

type PkgJson = {
  name: string;
  description?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  imports?: Record<string, string>;
  overrides?: Record<string, string>;
  patchedDependencies?: Record<string, string>;
  scripts?: Record<string, string>;
  packageManager?: string;
  trustedDependencies?: string[];
  workspaces?: string[] | WorkspaceCatalogs;
  version: string;
};

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const { values: flags, positionals } = (() => {
  try {
    return parseArgs({
      allowPositionals: true,
      options: {
        name: { type: "string" },
        symbol: { type: "string" },
        material: { type: "string" },
        description: { type: "string" },
        url: { type: "string" },
        domain: { type: "string" },
        worker: { type: "string" },
        "redirects-file": { type: "string" },
        local: { type: "boolean", default: false },
        registry: { type: "string" },
        core: { type: "string" },
        textures: { type: "string" },
        check: { type: "string" },
        "no-install": { type: "boolean", default: false },
        "keep-failed": { type: "boolean", default: false },
      },
    });
  } catch (error) {
    return fail(`${(error as Error).message}\n${USAGE}`);
  }
})();

const [kind, folder] = positionals;
if ((kind !== "svelte" && kind !== "astro") || !folder) fail(USAGE);
if (flags.local && flags.registry) fail("--local serves its own registry, so it can't take --registry.");

const dest = resolve(process.cwd(), folder);
const fromRoot = relative(root, dest);
if (!fromRoot.startsWith("..") && !isAbsolute(fromRoot)) {
  fail(`${dest} is inside the brand repo, whose workspaces would claim it. Pick a folder outside it, like ../my-site.`);
}
if (existsSync(dest) && readdirSync(dest).length > 0) fail(`${dest} exists and is not empty.`);

const name = flags.name ?? basename(dest);
if (/["'`\\$<>{}\n]/.test(name))
  fail(
    "--name can't hold quotes, backslashes, $, braces or angle brackets, since it is written into the source: " + name,
  );
const description = flags.description ?? `The ${name} website.`;
if (/["'`\\$<>{}\n]/.test(description))
  fail("--description can't hold quotes, backslashes, $, braces or angle brackets: " + description);
const slug = name
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-+|-+$/g, "");
if (!slug) fail(`Can't make a package name from "${name}". Pass --name.`);
const siteUrl = flags.url ? normalizeSiteUrl(flags.url) : "https://example.com";
const known = hmziqSites.find((site) => site.id === slug && (!flags.url || site.href === siteUrl));
const material = flags.material ?? (known ? known.material : TEMPLATE_MATERIAL);
if (material && !existsSync(join(root, "packages/brand-textures/shader-textures", `${material}-480.webp`)))
  fail(`--material names no texture in packages/brand-textures/shader-textures: ${material}`);
const letters = name.replace(/[^\p{L}\p{N}]/gu, "");
const symbol = flags.symbol ?? known?.symbol ?? `${letters.charAt(0).toUpperCase()}${letters.charAt(1).toLowerCase()}`;
if ([...symbol].length !== 2) fail(`--symbol takes two letters; "${name}" gives "${symbol}".`);

let domain: string | undefined;
if (flags.domain) {
  domain = bareHostname(flags.domain);
  if (!domain)
    fail(`--domain must be a bare hostname like example.org, with no scheme, path, port or wildcard: ${flags.domain}`);
} else {
  const host = new URL(siteUrl).hostname;
  domain = host === "example.com" ? undefined : bareHostname(host);
}
const worker = flags.worker ?? slug;
if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(worker) || worker.length > 63)
  fail(`--worker must be a slug-safe worker name (lowercase letters, digits, hyphens): ${worker}`);
const redirectsFile = flags["redirects-file"] ? resolve(process.cwd(), flags["redirects-file"]) : undefined;
if (redirectsFile) {
  if (!existsSync(redirectsFile)) fail(`--redirects-file not found: ${redirectsFile}`);
  validateRedirectRules(readFileSync(redirectsFile, "utf8"), flags["redirects-file"] ?? redirectsFile);
}

const install = !flags["no-install"];
const coreVersion = readJson<PkgJson>(join(root, "packages/brand-core/package.json")).version;
const texturesVersion = readJson<PkgJson>(join(root, "packages/brand-textures/package.json")).version;
const checkVersion = readJson<PkgJson>(join(root, "packages/brand-check/package.json")).version;
const boilerplate = join(root, "boilerplates", `${kind}-app`);
const assetsFolder = join(dest, kind === "astro" ? "public" : "static");
const copyIntegration = join(root, "packages/brand-astro/integration/copy.ts");
const log = (step: string): void => console.log(`\n== ${step}`);

if (install && !flags.local) await checkSources();

let server: RegistryServer | undefined;
let packed: PackedCore | undefined;
let packedTextures: PackedCore | undefined;
let packedCheck: PackedCore | undefined;
let finished = false;
const created = !existsSync(dest);
try {
  let coreSpec = flags.core ?? `^${coreVersion}`;
  let texturesSpec = flags.textures ?? `^${texturesVersion}`;
  let checkSpec = flags.check ?? `^${checkVersion}`;
  let registry = (flags.registry ?? REGISTRY_BASE).replace(/\/+$/, "");
  const serverArgs: string[] = [];

  if (flags.local) {
    log("Packing core and building the registries from this checkout");
    if (!flags.core) {
      packed = packCore();
      coreSpec = packed.spec;
    }
    if (!flags.textures) {
      packedTextures = packTextures();
      texturesSpec = packedTextures.spec;
    }
    if (!flags.check) {
      packedCheck = packCheck();
      checkSpec = packedCheck.spec;
    }
    buildRegistries();
    serverArgs.push("--without-core");
    server = await serveRegistries(serverArgs);
    registry = server.url;
  }

  log(`Copying boilerplates/${kind}-app -> ${dest}`);
  mkdirSync(dest, { recursive: true });
  cpSync(boilerplate, dest, {
    recursive: true,
    filter: (src) =>
      !/^(node_modules|dist|build|\.svelte-kit|\.astro|tsconfig\.tsbuildinfo|src[\\/](lib[\\/])?paraglide|project\.inlang[\\/]cache)([\\/]|$)/.test(
        relative(boilerplate, src),
      ),
  });

  rmSync(join(dest, kind === "astro" ? "src/pages/kit/visual" : "src/routes/kit/visual"), {
    recursive: true,
    force: true,
  });

  log(`Naming it ${name}`);
  const pkgPath = join(dest, "package.json");
  const pkg = readJson<PkgJson>(pkgPath);
  const rootPkg = readJson<PkgJson>(join(root, "package.json"));
  pkg.name = slug;
  delete pkg.description;
  const core = vendorCore(coreSpec);
  const textures = vendorCore(texturesSpec);
  const check = vendorCore(checkSpec);
  for (const section of [pkg.dependencies, pkg.devDependencies]) {
    if (section?.["@hmziqrs/brand-core"]) section["@hmziqrs/brand-core"] = core;
    if (section?.["@hmziqrs/brand-textures"]) section["@hmziqrs/brand-textures"] = textures;
  }
  resolveCatalogs(pkg, rootPkg);
  console.log(`   @hmziqrs/brand-core: ${core}`);
  console.log(`   @hmziqrs/brand-textures: ${textures}`);
  console.log(`   @hmziqrs/brand-check: ${check}`);
  pkg.trustedDependencies = ["sharp"];
  if (rootPkg.overrides?.typescript) {
    pkg.overrides = { ...pkg.overrides, typescript: rootPkg.overrides.typescript };
  }
  if (kind === "svelte" && rootPkg.patchedDependencies) {
    pkg.patchedDependencies = rootPkg.patchedDependencies;
    for (const patch of Object.values(rootPkg.patchedDependencies)) cpSync(join(root, patch), join(dest, patch));
  }
  if (rootPkg.packageManager) pkg.packageManager = rootPkg.packageManager;
  writeJson(pkgPath, pkg);
  writeReadme();
  writeAgeGate();
  rewriteAll(join(dest, "src"), [
    [new RegExp(`\\b${kind}-app\\b`, "g"), name],
    [/\bsite: (["'])(?:freeoxide|blog|hmziq)\1/g, `site: $1${name}$1`],
    [/\bsite=(["'])(?:freeoxide|blog|hmziq)\1/g, `site=$1${name}$1`],
  ]);
  renderIcons();

  log(kind === "astro" ? "Wiring #brand at the kit folder" : "Wiring $brand at the kit folder");
  wireKit();
  ensureStatic(pkgPath);
  addProjectTooling(pkgPath, check);
  writeCloudflareConfig(dest, { name: worker, domain });
  writeHeaders(dest, kind);
  writeRedirects(dest, redirectsFile);
  writeEnvExample(dest);
  writeComponents(registry);

  if (install) {
    log("bun install");
    run("bun", ["install"], dest);

    log(`Installing the kit from ${registry}/r/${kind}`);
    const kit = `${registry}/r/${kind}/kit.json`;
    if (kind === "svelte") run("bunx", ["shadcn-svelte", "add", kit, "--yes", "--overwrite"], dest);
    else {
      run("bunx", ["shadcn@4.24.1", "add", kit, "--yes", "--overwrite"], dest);
      const kitDir = join(dest, "src/components/brand");
      rewriteAll(kitDir, [[/(["'])src\/components\/brand\//g, "$1$$brand/"]]);
      run("bun", [join(root, "scripts/codemods/brand-imports.ts"), "--root", kitDir, "--src", kitDir], dest);
      writeCopySources(kitDir);
    }
  }

  runBrandInit(dest);

  if (server || /^https?:\/\/(127\.0\.0\.1|localhost)\b/.test(registry)) writeComponents(REGISTRY_BASE);

  finished = true;
  log("Done");
  console.log(`  ${dest}`);
  console.log("  cd into it, then `bun run dev`.");
  console.log("  Still placeholders: the words in src/lib/example.ts.");
  console.log("  The build draws /og.png from the site config with renderOgPng. Don't add an og.png file.");
} catch (error) {
  console.error(`\nnew-project failed: ${(error as Error).message}`);
  process.exitCode = 1;
} finally {
  server?.kill();
  packed?.cleanup();
  packedTextures?.cleanup();
  packedCheck?.cleanup();
  if (!finished && created && existsSync(dest)) {
    if (flags["keep-failed"]) console.error(`Kept ${dest} for inspection.`);
    else {
      rmSync(dest, { recursive: true, force: true });
      console.error(`Removed ${dest}.`);
    }
  }
}

async function checkSources(): Promise<void> {
  const problems: string[] = [];
  if (!flags.core && !isCoreOnNpm(coreVersion)) problems.push(`@hmziqrs/brand-core ${coreVersion} is not on npm.`);
  const kit = `${(flags.registry ?? REGISTRY_BASE).replace(/\/+$/, "")}/r/${kind}/kit.json`;
  const status = await fetch(kit, { method: "HEAD" }).then(
    (r) => String(r.status),
    (e: Error) => e.message,
  );
  if (status !== "200") problems.push(`${kit} answered ${status}.`);
  if (problems.length === 0) return;
  fail(
    [
      "The kit isn't published yet, so there is nothing to install from:",
      ...problems.map((p) => `  ${p}`),
      "Nothing was written. To start a project from this checkout instead:",
      `  bun run new-project ${kind} ${folder} --local`,
    ].join("\n"),
  );
}

function vendorCore(spec: string): string {
  if (!spec.startsWith("file:")) return spec;
  const tarball = spec.slice("file:".length);
  mkdirSync(join(dest, "vendor"), { recursive: true });
  cpSync(tarball, join(dest, "vendor", basename(tarball)));
  return `file:./vendor/${basename(tarball)}`;
}

function renderIcons(): void {
  rmSync(join(dest, "icons"), { recursive: true, force: true });
  const rendered = mkdtempSync(join(tmpdir(), "brand-icons-"));
  try {
    const result = Bun.spawnSync(
      [
        "bun",
        join(root, "scripts/assets/render-assets.ts"),
        "--name",
        name,
        "--symbol",
        symbol,
        "--out",
        rendered,
        ...(material ? ["--material", material] : []),
      ],
      { cwd: root, stdout: "pipe", stderr: "pipe" },
    );
    if (result.exitCode !== 0) throw new Error(`the icons did not render: ${result.stderr.toString().trim()}`);
    mkdirSync(assetsFolder, { recursive: true });
    for (const file of ICON_FILES) {
      rmSync(join(assetsFolder, file), { force: true });
      if (existsSync(join(rendered, file))) copyFileSync(join(rendered, file), join(assetsFolder, file));
    }
  } finally {
    rmSync(rendered, { recursive: true, force: true });
  }
  const manifest = readJson<{ name?: string }>(join(assetsFolder, "site.webmanifest"));
  if (manifest.name !== name) throw new Error(`${assetsFolder} has the icons of "${manifest.name}", not "${name}".`);
  console.log(`   icons: ${name} (${symbol}, ${material ?? "no material"}) in ${relative(dest, assetsFolder)}/`);
  if (!flags.material && !known) console.log("   Pass --material <name> to give the site its own material.");
}

function wireKit(): void {
  if (kind === "svelte") {
    rewrite(join(dest, "vite.config.ts"), [
      [
        /const brand = fileURLToPath\(new URL\(['"][^'"]+['"], import\.meta\.url\)\);/,
        'const brand = fileURLToPath(new URL("./src/lib/brand", import.meta.url));',
      ],
    ]);
    rewriteIf(join(dest, "vite.config.ts"), [
      [/['"](?:\.\.\/)+packages\/brand-core\/src\/([^'"]+)\.js['"]/g, '"@hmziqrs/brand-core/$1"'],
    ]);
    rewrite(join(dest, "tsconfig.json"), [[/\.\.\/\.\.\/packages\/brand-svelte\/src\/lib/g, "./src/lib/brand"]]);
    rewrite(join(dest, "src/app.css"), [
      [/^@source "\.\.\/\.\.\/\.\.\/packages\/brand-svelte\/src";$/m, '@source "./lib/brand";'],
    ]);
    rewriteIf(join(dest, "src/lib/example.ts"), [
      [/(export const site = \{\s*name: )['"][^'"]*['"]/, `$1${JSON.stringify(name)}`],
    ]);
    rewriteIf(join(dest, "src/lib/site.ts"), [
      [/^(\s*)name: "[^"]*",/m, "$1name: " + JSON.stringify(name) + ","],
      [/^(\s*)wordmark: "[^"]*",/m, "$1wordmark: " + JSON.stringify(name) + ","],
      [/^(\s*)url: "[^"]*",/m, "$1url: " + JSON.stringify(siteUrl) + ","],
      [/\bid:\s*(["'])[^"']*\1/, `id: ${JSON.stringify(slug)}`],
      [/^(\s*)material: "[^"]*",/m, "$1material: " + JSON.stringify(material) + ","],
      ...presetRewrites(),
      ...cardRewrites(),
    ]);
    return;
  }
  const pkgPath = join(dest, "package.json");
  const pkg = readJson<PkgJson>(pkgPath);
  pkg.imports = { ...pkg.imports, "#brand/*": "./src/components/brand/*" };
  delete pkg.dependencies?.["@hmziqrs/brand-astro"];
  writeJson(pkgPath, pkg);
  rewriteIf(join(dest, "src/styles/app.css"), [[/^@source "(?:\.\.\/)+packages\/brand-astro\/src";\n/m, ""]]);
  rewrite(join(dest, "astro.config.ts"), [
    [/^import brand from "@hmziqrs\/brand-astro\/integration";\n/m, 'import brand from "./brand-copy.ts";\n'],
    [/\bbrand\(\{\s*site:\s*(["'])[^"']*\1/, 'brand({ site: "./src/site.ts"'],
  ]);
  writeFileSync(join(dest, "brand-copy.ts"), readFileSync(copyIntegration, "utf8"));
  writeSiteModule();
}

function presetRewrites(): [RegExp, string][] {
  if (!known) return [];
  return [
    [
      /^import \{ defineSite \} from "@hmziqrs\/brand-core\/site";\n/m,
      'import { hmziq } from "@hmziqrs/brand-core/presets/hmziq";\nimport { defineSite } from "@hmziqrs/brand-core/site";\n',
    ],
    [/^export default defineSite\(\{\n/m, "export default defineSite({\n  preset: hmziq,\n"],
    ...(material === known.material ? ([[/^ {2}material: [^\n]*,\n/m, ""]] as [RegExp, string][]) : []),
    [/^ {2}maker: "[^"]*",\n/m, "maker" in known ? `  maker: ${JSON.stringify(known.maker)},\n` : ""],
    [/^ {2}socials: \[\n[\s\S]*?^ {2}\],\n/m, ""],
    [/^ {2}author: \{\n[\s\S]*?^ {2}\},\n/m, ""],
  ];
}

function cardRewrites(): [RegExp, string][] {
  return [
    [/^(\s*)description: "[^"]*",/m, "$1description: " + JSON.stringify(description) + ","],
    [/(\bog: \{ image: \{[^}]*\balt: )"[^"]*"/, "$1" + JSON.stringify(name)],
    ...(known ? [] : ([[/^ {2}maker: "[^"]*",\n/m, ""]] as [RegExp, string][])),
  ];
}

function writeSiteModule(): void {
  const file = join(dest, "src/site.ts");
  if (existsSync(file)) {
    rewriteIf(file, [
      [/^(\s*)name: "[^"]*",/m, "$1name: " + JSON.stringify(name) + ","],
      [/^(\s*)wordmark: "[^"]*",/m, "$1wordmark: " + JSON.stringify(name) + ","],
      [/^(\s*)url: "[^"]*",/m, "$1url: " + JSON.stringify(siteUrl) + ","],
      [/\bid:\s*(["'])[^"']*\1/, `id: ${JSON.stringify(slug)}`],
      [/^(\s*)material: "[^"]*",/m, "$1material: " + JSON.stringify(material) + ","],
      [/\bicons:\s*\{\s*dir:\s*(["'])[^"']*\1\s*\}/, 'icons: { dir: "./public" }'],
      ...presetRewrites(),
      ...cardRewrites(),
    ]);
    return;
  }
  writeFileSync(
    file,
    [
      'import { defineSite } from "@hmziqrs/brand-core/site";',
      "",
      "export default defineSite({",
      `  id: ${JSON.stringify(slug)},`,
      `  name: ${JSON.stringify(name)},`,
      `  url: ${JSON.stringify(siteUrl)},`,
      `  description: ${JSON.stringify(description)},`,
      `  material: ${JSON.stringify(material)},`,
      '  icons: { dir: "./public" },',
      "  nav: [],",
      "});",
      "",
    ].join("\n"),
  );
}

function writeCopySources(kitDir: string): void {
  const file = join(kitDir, "styles/sources.css");
  if (!existsSync(join(kitDir, "styles"))) return;
  writeFileSync(file, ['@source "../";', '@import "@hmziqrs/brand-core/sources.css";', ""].join("\n"));
}

function projectLocales(): { baseLocale: string; locales: string[] } {
  const settings = readJson<{ baseLocale?: string; locales?: string[] }>(join(dest, "project.inlang/settings.json"));
  const baseLocale = settings.baseLocale ?? "en";
  return { baseLocale, locales: settings.locales ?? [baseLocale] };
}

function writeTrailingSlash(): void {
  const path = join(dest, kind === "astro" ? "src/site.ts" : "src/lib/site.ts");
  const source = readFileSync(path, "utf8");
  const setting = `trailingSlash: "${TRAILING_SLASH}"`;
  writeFileSync(
    path,
    /\btrailingSlash:/.test(source)
      ? source.replace(/\btrailingSlash:\s*["'][^"']*["']/, setting)
      : source.replace(/^( *)url: .*\n/m, (line, indent: string) => `${line}${indent}${setting},\n`),
  );
  const content = join(dest, "src/content");
  if (existsSync(content)) rewriteAll(content, [[/(\]\(\/[^)\s#?.]*[^)\s#?./])(?=[)#?])/g, "$1/"]]);
}

function pruneDemoDeps(pkg: PkgJson, deps: readonly string[]): void {
  for (const dep of deps) {
    delete pkg.dependencies?.[dep];
    delete pkg.devDependencies?.[dep];
  }
}

function ensureStatic(pkgPath: string): void {
  log("Making it static");
  writeTrailingSlash();
  const pkg = readJson<PkgJson>(pkgPath);
  const remove = (...paths: string[]): void => {
    for (const path of paths) rmSync(join(dest, path), { recursive: true, force: true });
  };
  if (kind === "astro") {
    pruneDemoDeps(pkg, ["@astrojs/node", "simple-icons", "three"]);
    const { baseLocale, locales } = projectLocales();
    const fallback = Object.fromEntries(
      locales.filter((locale) => locale !== baseLocale).map((locale) => [locale, baseLocale]),
    );
    const i18n = JSON.stringify({
      defaultLocale: baseLocale,
      locales,
      fallback,
      routing: { prefixDefaultLocale: false, fallbackType: "rewrite" },
    });
    const configPath = join(dest, "astro.config.ts");
    rewriteIf(configPath, [
      [/^import node from "@astrojs\/node";\n/m, ""],
      [
        /(?:^\s*\/\/.*\n)*^\s*adapter: node\(.*\),\n\s*output: "server",\n/m,
        `  output: "static",\n  trailingSlash: "${TRAILING_SLASH}",\n`,
      ],
      [/^\s*adapter: node\(.*\),\n/m, ""],
      [/\boutput:\s*"server"/, 'output: "static"'],
      [/\btrailingSlash:\s*["'][^"']*["']/, `trailingSlash: "${TRAILING_SLASH}"`],
      [/^(\s*)site:\s*["'][^"']*["'],/m, `$1site: ${JSON.stringify(siteUrl)},`],
      [/,\s*css:\s*"all"/, ""],
      [/^\s*optimizeDeps:\s*\{\s*exclude:\s*\["simple-icons"\],?\s*\},?\n/m, ""],
    ]);
    const config = readFileSync(configPath, "utf8");
    const insertions: [RegExp, string][] = [];
    if (!/^\s*site:/m.test(config))
      insertions.push([/(export default defineConfig\(\{\n)/, `$1  site: ${JSON.stringify(siteUrl)},\n`]);
    if (!/^\s*output:/m.test(config))
      insertions.push([/(export default defineConfig\(\{\n(?:\s*site:[^\n]*\n)?)/, '$1  output: "static",\n']);
    if (!/^\s*trailingSlash:/m.test(config))
      insertions.push([/(^\s*output:\s*"static",\n)/m, `$1  trailingSlash: "${TRAILING_SLASH}",\n`]);
    if (!/^\s*i18n:/m.test(config)) insertions.push([/(^\s*trailingSlash:\s*"[^"]*",\n)/m, `$1  i18n: ${i18n},\n`]);
    rewriteIf(configPath, insertions);
    remove("src/pages/app", "src/pages/kit", "src/actions", "src/components/app", "src/components/kit", "src/lib/app");
  } else {
    pruneDemoDeps(pkg, ["@sveltejs/adapter-bun", "simple-icons", "@tanstack/table-core", "zod"]);
    pkg.devDependencies = { ...pkg.devDependencies, "@sveltejs/adapter-static": "^4.0.1" };
    setStaticSvelteBuild(pkg);
    const { baseLocale, locales } = projectLocales();
    const entries = JSON.stringify([
      "*",
      ...locales.filter((locale) => locale !== baseLocale).map((locale) => `/${locale}`),
    ]);
    const vitePath = join(dest, "vite.config.ts");
    rewriteIf(vitePath, [
      [/from ['"]@sveltejs\/adapter-bun['"];/, 'from "@sveltejs/adapter-static";'],
      [/^\s*optimizeDeps:\s*\{\s*exclude:\s*\["simple-icons"\],?\s*\},?\n/m, ""],
    ]);
    const viteConfig = readFileSync(vitePath, "utf8");
    const fixes: [RegExp, string][] = [];
    if (!/fallback:\s*["']404\.html["']/.test(viteConfig))
      fixes.push([/adapter: adapter\(\)/, 'adapter: adapter({ fallback: "404.html" })']);
    if (!/paths:\s*\{\s*relative:\s*false\s*\}/.test(viteConfig))
      fixes.push([/(adapter: adapter\(\{[^}]*\}\))/, "$1,\n\t\t\tpaths: { relative: false }"]);
    if (!/prerender:\s*\{/.test(viteConfig))
      fixes.push([
        /(paths:\s*\{\s*relative:\s*false\s*\})/,
        `$1,\n\t\t\tprerender: { handleMissingId: 'ignore', entries: ${entries} }`,
      ]);
    rewriteIf(vitePath, fixes);
    remove(
      "src/routes/app",
      "src/routes/kit",
      "src/lib/app",
      "src/lib/auth-form.svelte.ts",
      "src/lib/auth-frame.svelte",
      "src/lib/auth-schemas.ts",
      "src/lib/demo-load.svelte.ts",
      "src/lib/demo-state.svelte.ts",
      "src/lib/demo-state-switch.svelte",
      "src/lib/settings-form.svelte.ts",
      "src/lib/settings-schemas.ts",
      "src/lib/settings-tabs.ts",
    );
    const layoutPath = join(dest, "src/routes/+layout.ts");
    writeFileSync(
      layoutPath,
      `${readFileSync(layoutPath, "utf8").trimEnd()}\n\nexport const prerender = true;\nexport const trailingSlash = "${TRAILING_SLASH}";\n`,
    );
  }
  pkg.scripts ??= {};
  pkg.scripts.postbuild =
    kind === "astro"
      ? "pagefind --site dist --output-path dist/pagefind"
      : "pagefind --site build --output-path build/pagefind";
  writeJson(pkgPath, pkg);
}

function setStaticSvelteBuild(pkg: PkgJson): void {
  if (pkg.scripts?.build === "bun run --bun vite build") pkg.scripts.build = "vite build";
}
function writeComponents(registry: string): void {
  if (kind === "svelte") {
    writeJson(join(dest, "components.json"), {
      $schema: "https://shadcn-svelte.com/schema.json",
      tailwind: { css: "src/app.css", baseColor: "neutral" },
      aliases: {
        components: "$brand/components",
        utils: "$brand/brand-utils",
        ui: "$brand/ui",
        hooks: "$brand/hooks",
        lib: "$brand",
      },
      typescript: true,
      registry: `${registry}/r/svelte`,
      style: "vega",
      iconLibrary: "lucide",
    });
    return;
  }
  writeJson(join(dest, "components.json"), {
    $schema: "https://ui.shadcn.com/schema.json",
    style: "new-york",
    rsc: false,
    tailwind: { config: "", css: "src/styles/app.css", baseColor: "neutral", cssVariables: true },
    aliases: {
      components: "src/components",
      utils: "src/lib/utils",
      ui: "src/components/ui",
      lib: "src/lib",
      hooks: "src/hooks",
    },
    iconLibrary: "lucide",
    registries: { "@hmziq": `${registry}/r/astro/{name}.json` },
  });
}

function writeAgeGate(): void {
  const oneDayInSeconds = 24 * 60 * 60;
  const ownPackages = [
    "@hmziqrs/brand-core",
    "@hmziqrs/brand-textures",
    "@hmziqrs/brand-check",
    "@hmziqrs/brand-astro",
    "@hmziqrs/brand-svelte",
  ];
  writeFileSync(
    join(dest, "bunfig.toml"),
    [
      "[install]",
      `minimumReleaseAge = ${oneDayInSeconds}`,
      `minimumReleaseAgeExcludes = ${JSON.stringify(ownPackages)}`,
      "",
    ].join("\n"),
  );
}

function normalizeSiteUrl(raw: string): string {
  const url = ((): URL => {
    try {
      return new URL(raw);
    } catch {
      return fail(`--url is not a valid URL: ${raw}`);
    }
  })();
  if (url.protocol !== "https:") fail(`--url must be an https URL: ${raw}`);
  if (url.username || url.password) fail("--url can't carry credentials.");
  if (url.search || url.hash) fail("--url can't carry a query or fragment.");
  return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
}

function bareHostname(value: string): string | undefined {
  const host = value.trim().toLowerCase();
  if (!host || host.length > 253 || host.includes("*") || host.includes("/") || host.includes(":")) return undefined;
  const labels = host.split(".");
  if (labels.some((label) => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))) return undefined;
  return host;
}

function validateRedirectRules(content: string, label: string): void {
  const codes = new Set(["301", "302", "303", "307", "308", "200"]);
  let rules = 0;
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    rules += 1;
    const fields = trimmed.split(/\s+/);
    if (fields.length < 2 || fields.length > 3) fail(`${label}: redirect rules need 2 or 3 fields: ${trimmed}`);
    if (fields[2] !== undefined && !codes.has(fields[2]))
      fail(`${label}: unsupported redirect status ${fields[2]} in: ${trimmed}`);
  }
  if (rules > 2100) fail(`${label}: ${rules} redirect rules exceeds the 2100 rule limit.`);
}

function addProjectTooling(pkgPath: string, brandCheckSpec: string): void {
  const pkg = readJson<PkgJson>(pkgPath);
  pkg.devDependencies = { ...pkg.devDependencies, cf: "1.0.0", "@hmziqrs/brand-check": brandCheckSpec };
  const outDir = kind === "astro" ? "./dist" : "./build";
  pkg.scripts ??= {};
  pkg.scripts.deploy = `bun run build && cf deploy ${outDir}`;
  pkg.scripts["deploy:preview"] = `bun run build && cf previews deploy ${outDir}`;
  pkg.scripts["deploy:dry"] = `bun run build && cf deploy ${outDir} --dry-run`;
  pkg.scripts.typecheck ??=
    kind === "astro"
      ? "astro sync && bun check --no-script --runExternalCode"
      : "svelte-kit sync && svelte-check --tsconfig ./tsconfig.json --fail-on-warnings";
  pkg.scripts.lint =
    "bun lint --no-script --type-aware --deny-warnings --report-unused-disable-directives-severity=error";
  pkg.scripts.fmt = "bun fmt --no-script";
  pkg.scripts["fmt:check"] = "bun fmt --no-script --check";
  pkg.scripts["brand:check"] = "bunx --bun hmziq-brand check";
  pkg.scripts["brand:check:source"] = "bunx --bun hmziq-brand check --no-html";
  pkg.scripts["i18n:check"] = `bunx --bun hmziq-brand i18n --project project.inlang --outdir ${
    kind === "astro" ? "src/paraglide" : "src/lib/paraglide"
  } --strict`;
  pkg.scripts.doctor = "bunx --bun hmziq-brand doctor";
  writeJson(pkgPath, pkg);
}

function writeCloudflareConfig(target: string, options: { name: string; domain?: string }): void {
  const lines = [
    'import { defineConfig } from "cf/config";',
    "",
    "export default defineConfig({",
    "  worker: {",
    `    name: ${JSON.stringify(options.name)},`,
    '    compatibilityDate: "2026-11-01",',
    ...(options.domain
      ? [`    domains: [${JSON.stringify(options.domain)}],`, "    workersDev: false,"]
      : ["    workersDev: true,"]),
    "    previewUrls: true,",
    "    assets: {",
    '      htmlHandling: "force-trailing-slash",',
    '      notFoundHandling: "404-page",',
    "    },",
    "  },",
    "});",
    "",
  ];
  writeFileSync(join(target, "cloudflare.config.ts"), lines.join("\n"));
}

function headersText(headerKind: string): string {
  const lines = [
    "/*",
    "  Strict-Transport-Security: max-age=63072000; includeSubDomains",
    "  X-Content-Type-Options: nosniff",
    "  X-Frame-Options: SAMEORIGIN",
    "  Content-Security-Policy: default-src 'self'; script-src 'self' https://www.gstatic.com https://www.googletagmanager.com 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.google-analytics.com https://*.googletagmanager.com; font-src 'self' data:; connect-src 'self' https://www.gstatic.com https://www.googleapis.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://firebase.googleapis.com https://firebaseinstallations.googleapis.com https://firebaseremoteconfig.googleapis.com; worker-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'; upgrade-insecure-requests",
    "  Referrer-Policy: strict-origin-when-cross-origin",
    "  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    "  Cross-Origin-Opener-Policy: same-origin",
    "  Cache-Control: public, max-age=0, must-revalidate",
    "",
  ];
  const block = (route: string, cache: string, ...extra: string[]): void => {
    lines.push(route, "  ! Cache-Control", `  Cache-Control: ${cache}`, ...extra, "");
  };
  const mediaCache = "public, max-age=86400, stale-while-revalidate=604800, stale-if-error=604800";
  const feedCache = "public, max-age=3600, stale-while-revalidate=86400, stale-if-error=86400";
  const immutableCache = "public, max-age=31536000, immutable";
  if (headerKind === "svelte") block("/version.json", "public, max-age=0, must-revalidate");
  for (const route of [
    "/og.png",
    "/og/*",
    "/covers/*",
    "/fonts/*",
    "/favicon*",
    "/icon-*.png",
    "/apple-touch-icon.png",
    "/maskable-512.png",
  ])
    block(route, mediaCache);
  for (const route of [
    "/site.webmanifest",
    "/robots.txt",
    "/sitemap*.xml",
    "/feed.xml",
    "/feed.atom",
    "/:locale/feed.xml",
    "/:locale/feed.atom",
    "/llms*.txt",
  ])
    block(route, feedCache);
  block("/*.md", feedCache, "  ! Content-Type", "  Content-Type: text/markdown; charset=utf-8");
  block("/*.txt", feedCache, "  ! Content-Type", "  Content-Type: text/plain; charset=utf-8");
  block("/pagefind/pagefind.js", "public, max-age=3600, stale-while-revalidate=86400");
  block("/pagefind/pagefind-worker.js", "public, max-age=3600, stale-while-revalidate=86400");
  block("/pagefind/pagefind-entry.json", "public, max-age=0, must-revalidate");
  block("/pagefind/wasm.*.pagefind", "public, max-age=3600, stale-while-revalidate=86400");
  for (const route of [
    "/pagefind/filter/*",
    "/pagefind/fragment/*",
    "/pagefind/index/*",
    "/pagefind/*.pf_meta",
    "/_brand/textures/*",
    headerKind === "astro" ? "/_astro/*" : "/_app/immutable/*",
  ])
    block(route, immutableCache);
  return `${lines.join("\n")}\n`;
}
function writeHeaders(target: string, headerKind: string): void {
  writeFileSync(join(target, headerKind === "astro" ? "public" : "static", "_headers"), headersText(headerKind));
}

function writeRedirects(target: string, sourceFile?: string): void {
  const sitemapRule = "/sitemap.xml /sitemap-index.xml 301";
  const given = sourceFile ? readFileSync(sourceFile, "utf8") : "# Redirects\n";
  const ended = given.endsWith("\n") ? given : `${given}\n`;
  const content = /^\s*\/sitemap\.xml\s/m.test(given) ? ended : `${ended}${sitemapRule}\n`;
  validateRedirectRules(content, sourceFile ?? "_redirects");
  writeFileSync(join(target, kind === "astro" ? "public" : "static", "_redirects"), content);
}

function writeEnvExample(target: string): void {
  const lines = [
    "# Analytics runs in production builds when Firebase config is set. Set to false to turn it off.",
    "PUBLIC_ANALYTICS=",
    "# Firebase Analytics. Leave blank to run without analytics.",
    "PUBLIC_FIREBASE_API_KEY=",
    "PUBLIC_FIREBASE_AUTH_DOMAIN=",
    "PUBLIC_FIREBASE_PROJECT_ID=",
    "PUBLIC_FIREBASE_STORAGE_BUCKET=",
    "PUBLIC_FIREBASE_MESSAGING_SENDER_ID=",
    "PUBLIC_FIREBASE_APP_ID=",
    "PUBLIC_FIREBASE_MEASUREMENT_ID=",
    "# Turnstile site key for forms. Leave blank to disable the widget.",
    "PUBLIC_TURNSTILE_SITEKEY=",
    "",
  ];
  writeFileSync(join(target, ".env.example"), lines.join("\n"));
}

function runBrandInit(target: string): void {
  if (!install) {
    console.log(`   brand init skipped: run \`bunx --bun hmziq-brand init\` in ${target} after install.`);
    return;
  }
  log("Scaffolding brand tooling (hmziq-brand init)");
  run("bunx", ["--bun", "hmziq-brand", "init"], target);
}

function writeReadme(): void {
  const built = kind === "astro" ? "dist/" : "build/";
  const kitDir = kind === "astro" ? "src/components/brand" : "src/lib/brand";
  const rootPkg = readJson<{ repository?: string | { url?: string } }>(join(root, "package.json"));
  const rawRepo = typeof rootPkg.repository === "string" ? rootPkg.repository : rootPkg.repository?.url;
  const repoUrl = (rawRepo ?? "https://github.com/hmziqrs/brand")
    .replace(/^git\+/, "")
    .replace(/\.git$/, "")
    .replace(/\/+$/, "");
  const domainLine = domain
    ? `The worker \`${worker}\` serves ${domain} (\`cloudflare.config.ts\`).`
    : `The worker \`${worker}\` runs at its workers.dev address until a domain is attached in Cloudflare.`;
  writeFileSync(
    join(dest, "README.md"),
    [
      `# ${name}`,
      "",
      `Started from the hmziq ${kind === "astro" ? "Astro" : "SvelteKit"} boilerplate. The kit lives in \`${kitDir}\`. The build is plain files in \`${built}\`, deployed as a Cloudflare Worker with static assets.`,
      "",
      "## Quickstart",
      "",
      "```sh",
      "bun install",
      "bun run dev",
      "bun run build",
      "bun run preview",
      "```",
      "",
      "## Deploy",
      "",
      "```sh",
      "bun run deploy",
      "bun run deploy:preview",
      "bun run deploy:dry",
      "```",
      "",
      `\`cf\` needs Node 22.23 or newer for its binary. Set \`CLOUDFLARE_API_TOKEN\` and \`CLOUDFLARE_ACCOUNT_ID\` in the environment. ${domainLine} To use a custom domain, attach it to the Worker in Cloudflare first. If the domain still points at a legacy Pages project, detach it there and delete the leftover CNAME record before deploying.`,
      "",
      "## Environment",
      "",
      "Copy `.env.example` to `.env` and fill in what the site uses. Blank values stay off, and analytics stays off outside production unless `PUBLIC_ANALYTICS=true`.",
      "",
      "## Languages",
      "",
      "`project.inlang/settings.json` is the source of truth for locales. The standard pages (privacy, terms, contact, FAQ intro, 404) come in English, Arabic and Chinese from the brand kit; your own strings go in `messages/{locale}.json`.",
      "",
      "## Published endpoints",
      "",
      "The boilerplate ships `/sitemap-index.xml`, which points to `/sitemap-0.xml` (`/sitemap.xml` redirects to the index), `/robots.txt`, `/feed.xml`, `/llms.txt`, a markdown twin for each page (such as `/index.md` and `/about.md`), and a 404 page. Response headers live in `_headers` and redirects in `_redirects`.",
      "",
      "## Before launch",
      "",
      "Replace the placeholders: the example words in `src/lib/example.ts` and the Firebase config in the site config or `.env`. The build draws `/og.png` from the site config with `renderOgPng`, so set the name, description and URL there and do not add an `og.png` file. Pricing is opt-out: remove the pricing page and its nav and footer links if the site has nothing to price.",
      "",
      `Migrating an existing site? See the [brand-migrate skill](${repoUrl}/blob/master/skills/brand-migrate/SKILL.md).`,
      "",
    ].join("\n"),
  );
}
function rewrite(path: string, replacements: [RegExp, string][]): void {
  let source = readFileSync(path, "utf8");
  for (const [pattern, replacement] of replacements) {
    pattern.lastIndex = 0;
    if (!pattern.test(source)) throw new Error(`${path}: expected ${pattern} and didn't find it`);
    pattern.lastIndex = 0;
    source = source.replace(pattern, replacement);
  }
  writeFileSync(path, source);
}

function rewriteIf(path: string, replacements: [RegExp, string][]): void {
  if (!existsSync(path)) return;
  const source = readFileSync(path, "utf8");
  const next = replacements.reduce((text, [pattern, replacement]) => text.replace(pattern, replacement), source);
  if (next !== source) writeFileSync(path, next);
}

function rewriteAll(dir: string, replacements: [RegExp, string][]): void {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      rewriteAll(path, replacements);
    } else if (/\.(ts|js|svelte|astro|md)$/.test(entry)) {
      const source = readFileSync(path, "utf8");
      const next = replacements.reduce((text, [pattern, replacement]) => text.replace(pattern, replacement), source);
      if (next !== source) writeFileSync(path, next);
    }
  }
}

function writeJson(path: string, value: unknown): void {
  writeFileSync(path, JSON.stringify(value, null, "\t") + "\n");
}

function resolveCatalogEntry(dep: string, spec: string, workspaces?: WorkspaceCatalogs): string {
  const catalogName = spec.slice("catalog:".length);
  const catalog = catalogName ? workspaces?.catalogs?.[catalogName] : workspaces?.catalog;
  const resolved = catalog?.[dep];
  if (!resolved) {
    const source = catalogName ? `workspaces.catalogs.${catalogName}` : "workspaces.catalog";
    throw new Error(`Could not resolve "${spec}" for "${dep}" from root package.json (${source}).`);
  }
  return resolved;
}

function resolveCatalogs(pkg: PkgJson, rootPkg: PkgJson): void {
  const workspaces = Array.isArray(rootPkg.workspaces) ? undefined : rootPkg.workspaces;
  for (const section of [pkg.dependencies, pkg.devDependencies]) {
    if (!section) continue;
    for (const [dep, spec] of Object.entries(section)) {
      if (spec.startsWith("catalog:")) section[dep] = resolveCatalogEntry(dep, spec, workspaces);
    }
  }
}

function run(command: string, argv: string[], cwd: string): void {
  const result = Bun.spawnSync([command, ...argv], { cwd, stdin: "inherit", stdout: "inherit", stderr: "inherit" });
  if (result.exitCode !== 0) throw new Error(`\`${command} ${argv.join(" ")}\` exited with ${result.exitCode}`);
}
