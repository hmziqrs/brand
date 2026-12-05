// Re-run after changing either; `bun run check:parity` verifies them.
// Every file carries an explicit target, so nothing depends on the builder guessing folders.

import { existsSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
import { buildItems, kebab, readJson, REGISTRY_BASE, walkFiles, writeJson, abs, rel, type Seed } from "./registry-lib.ts";

const root = fileURLToPath(new URL("..", import.meta.url));

type Piece = { name: string; group: string; svelteFile?: string; svelteItem?: string; astroFile?: string | null; pending?: "svelte" | "astro"; decision?: string };
type PieceSeed = Seed & { piece: Piece };
type StockSeed = Seed & { dir: string; kind: "stock-svelte" | "stock-astro" };
type Label = { kind?: string; group?: string; dir?: string; folder?: string };
type PkgJson = { version?: string; dependencies?: Record<string, string>; devDependencies?: Record<string, string>; peerDependencies?: Record<string, string> };

const roster: Piece[] = readJson<{ pieces: Piece[] }>(`${root}/packages/brand-roster/pieces.json`).pieces;
const coreVersion: string = readJson<PkgJson>(`${root}/packages/brand-core/package.json`).version ?? "";
const HOMEPAGE = `${REGISTRY_BASE}/`;

const GROUP_LABEL: Record<string, string> = { brand: "Brand piece", site: "Site block", content: "Content piece", app: "App block" };

function versionsFor(pkgPath: string): Record<string, string | undefined> {
  const pkg = readJson<PkgJson>(pkgPath);
  const core = readJson<PkgJson>(`${root}/packages/brand-core/package.json`);
  return { ...pkg.devDependencies, ...pkg.dependencies, core: coreVersion, three: core.peerDependencies?.three };
}

// `kit` names which kit this is: a piece pending there (packages/brand-roster/pieces.json `pending`) gets no item yet.
function pieceSeedsFor(kitSrc: string, fileOf: (piece: Piece) => string | undefined, stockDir: string, kit: "svelte" | "astro"): PieceSeed[] {
  const skipped = roster.filter((piece) => piece.pending === kit).length;
  if (skipped) console.log(`${kit}: ${skipped} piece${skipped === 1 ? "" : "s"} pending, no item yet`);
  return roster
    .filter((piece) => piece.pending !== kit)
    .filter((piece) => piece.pending === "svelte" || (piece.svelteFile && piece.svelteFile !== "not yet"))
    .filter((piece) => kit !== "svelte" || piece.svelteItem !== "not yet")
    .flatMap((piece): PieceSeed[] => {
      const file = fileOf(piece);
      if (!file || file === "not yet") return [];
      if (file.startsWith(`${stockDir}/`)) {
        return [];
      }
      if (file.endsWith(".stories.svelte") || file.endsWith(".stories.astro")) {
        return [];
      }
      if (!existsSync(abs(kitSrc, file))) {
        if (!piece.decision) console.warn(`! ${piece.name}: ${file} missing in this kit; item skipped`);
        return [];
      }
      return [{ name: kebab(piece.name), files: [abs(kitSrc, file)], piece }];
    });
}

function stockSeedsFor(kitSrc: string, stockDir: string, prefix: string): (Seed & { dir: string })[] {
  const stockRoot = `${kitSrc}/${stockDir}`;
  const shipped = (files: string[]): string[] => files.filter((file) => !file.endsWith(".stories.svelte"));
  return walkFiles(stockRoot)
    .map((file) => rel(stockRoot, file).split("/")[0])
    .filter((dir, index, all) => all.indexOf(dir) === index)
    .sort()
    .map((dir) => ({ name: `${prefix}${dir}`, dir, files: shipped(walkFiles(`${stockRoot}/${dir}`)) }));
}

// blocks/content/x -> "content-blocks", blocks/app/x -> "app-blocks",
// anything else -> its folder path, kebab'd.
const catchAllName = (kitSrc: string) => (file: string): string => {
  const segments = rel(kitSrc, file).split("/").slice(0, -1);
  // A file at the kit root has no folder to name its item after.
  return segments.reverse().map(kebab).join("-") || "kit-root";
};

// Shared helpers beside a folder's pieces get their own item: a piece depending back on a sibling through them
// forms a registry-dependency cycle, which the shadcn CLIs never finish installing. Same for the folder barrel.
function folderHelperSeedsFor(kitSrc: string, pieceFiles: Set<string>, exclude: (file: string) => unknown): Seed[] {
  const byName = new Map<string, string[]>();
  const folderOf = catchAllName(kitSrc);
  const blocksRoot = `${kitSrc}/blocks`;
  for (const file of walkFiles(blocksRoot)) {
    if (!file.endsWith(".ts") && !file.endsWith(".js")) continue;
    if (basename(file) === "index.ts" || basename(file) === "index.js") continue;
    if (exclude(file)) continue;
    if (pieceFiles.has(rel(kitSrc, file))) continue;
    const name = `${folderOf(file)}-shared`;
    if (!byName.has(name)) byName.set(name, []);
    byName.get(name).push(file);
  }
  return [...byName].map(([name, files]) => ({ name, files }));
}

function describe(kind: string | undefined, info: Label): string {
  switch (kind) {
    case "stock-svelte":
      return `shadcn-svelte's ${info.dir}, vendored with the brand's changes (packages/brand-svelte/README.md).`;
    case "stock-astro":
      return `Starwind UI's ${info.dir}, vendored with the brand's changes (packages/brand-astro/README.md).`;
    case "utils":
      return "The kit's shared utilities: cn() and styleText(), plus the files every piece imports (the Astro kit's types, base paths and site config).";
    case "kit":
      return "The kit barrel and stylesheet. Depends on every other item, so installing it installs the whole kit.";
    case "tool":
      return `Brand tool from the hmziq brand kit (BRAND.md section 9).`;
    case "piece":
      if (info.group === "app") return `${GROUP_LABEL.app} from the hmziq brand kit (BRAND.md section 9).`;
      return `${GROUP_LABEL[info.group] ?? "Piece"} from the hmziq brand kit (BRAND.md section 9).`;
    default:
      return `Files from "${info.folder}" the pieces roster does not list yet; they become their own items when their plan finishes and this script is re-run.`;
  }
}

function labelItems(_items: { name: string }[], pieceSeeds: PieceSeed[], stockSeeds: StockSeed[]): Map<string, Label> {
  const labels = new Map<string, Label>();
  for (const seed of pieceSeeds) labels.set(seed.name, { kind: seed.piece.svelteFile?.startsWith("tweakers/") ? "tool" : "piece", group: seed.piece.group });
  for (const seed of stockSeeds) labels.set(seed.name, { kind: seed.kind, dir: seed.dir });
  labels.set("utils", { kind: "utils" });
  labels.set("kit", { kind: "kit" });
  return labels;
}

function generateSvelte(): number {
  const kitRoot = `${root}/packages/brand-svelte`;
  const src = `${kitRoot}/src/lib`;
  const stockSeeds: StockSeed[] = stockSeedsFor(src, "ui", "ui-").map((s) => ({ ...s, kind: "stock-svelte" }));
  const pieceSeeds: PieceSeed[] = pieceSeedsFor(src, (piece) => piece.svelteFile, "ui", "svelte");
  // blocks/**/stories-data.ts ships in no registry item: only stories import it.
  const unshipped = new Set(roster.filter((piece) => piece.svelteItem === "not yet").map((piece) => piece.svelteFile));
  const exclude = (file: string): boolean =>
    file.endsWith(".stories.svelte") || basename(file).startsWith("stories-data") || unshipped.has(rel(src, file));
  const helperSeeds = folderHelperSeedsFor(
    src,
    new Set(pieceSeeds.map((seed) => rel(src, seed.files[0]))),
    exclude,
  );

  const items = buildItems({
    srcRoot: src,
    codeExtensions: [".svelte", ".ts", ".js", ".css"],
    exclude,
    versions: versionsFor(`${kitRoot}/package.json`),
    baseSeeds: [{ name: "utils", files: [abs(src, "utils.ts")] }, ...helperSeeds],
    stockSeeds,
    pieceSeeds,
    finalSeeds: [{ name: "kit", files: [abs(src, "index.ts"), abs(src, "styles/kit.css")] }],
    catchAllName: catchAllName(src),
  });

  const labels = labelItems(items, pieceSeeds, stockSeeds);
  const registry = {
    $schema: "https://shadcn-svelte.com/schema/registry.json",
    name: "hmziq-brand",
    homepage: HOMEPAGE,
    aliases: { lib: "$brand", ui: "$brand/ui", components: "$brand/components", utils: "$brand/utils", hooks: "$brand/hooks" },
    items: items.map((item) => ({
      name: item.name,
      type: "registry:lib",
      title: item.name,
      description: describe(labels.get(item.name)?.kind, { ...(labels.get(item.name) ?? { folder: item.name }) }),
      dependencies: item.dependencies,
      registryDependencies:
        item.name === "kit"
          ? items.filter((i) => i.name !== "kit").map((i) => `local:${i.name}`)
          : item.registryDependencies.map((d) => `local:${d}`),
      files: item.files.map((file) => ({ path: `src/lib/${file}`, type: "registry:file", target: file })),
    })),
  };
  writeJson(`${kitRoot}/registry.json`, registry);
  return registry.items.length;
}

function generateAstro(): number {
  const kitRoot = `${root}/packages/brand-astro`;
  const src = `${kitRoot}/src`;
  const stockSeeds: StockSeed[] = stockSeedsFor(src, "starwind", "starwind-").map((s) => ({ ...s, kind: "stock-astro" }));
  const pieceSeeds: PieceSeed[] = pieceSeedsFor(src, (piece) => piece.astroFile ?? piece.svelteFile?.replace(/\.svelte$/, ".astro"), "starwind", "astro");
  const helperSeeds = folderHelperSeedsFor(
    src,
    new Set(pieceSeeds.map((seed) => rel(src, seed.files[0]))),
    () => false,
  );

  const items = buildItems({
    srcRoot: src,
    codeExtensions: [".astro", ".ts", ".js", ".css", ".mjs"],
    exclude: () => false,
    versions: versionsFor(`${kitRoot}/package.json`),
    // The root files every piece imports (types, base paths, the site config and its module types) ride with utils, so no
    // piece owns them and two pieces never depend on each other through them.
    baseSeeds: [{ name: "utils", files: ["utils.ts", "types.ts", "paths.ts", "site.ts", "env.d.ts"].map((file) => abs(src, file)).filter((file) => existsSync(file)) }, ...helperSeeds],
    stockSeeds,
    pieceSeeds,
    // The kit item carries the stylesheet entry (index.css pulls in fonts.css, kit.css and the
    // sources.css fallback) so a copied kit has the same one-line CSS import as a linked one.
    finalSeeds: [{ name: "kit", files: [abs(src, "index.ts"), ...["kit.css", "index.css", "fonts.css", "sources.css"].map((file) => abs(src, `styles/${file}`))] }],
    catchAllName: catchAllName(src),
  });

  const labels = labelItems(items, pieceSeeds, stockSeeds);
  const registry = {
    $schema: "https://ui.shadcn.com/schema.json",
    name: "hmziq-brand-astro",
    homepage: HOMEPAGE,
    items: items.map((item) => ({
      name: item.name,
      type: "registry:file",
      title: item.name,
      description: describe(labels.get(item.name)?.kind, { ...(labels.get(item.name) ?? { folder: item.name }) }),
      dependencies: item.dependencies,
      registryDependencies:
        item.name === "kit"
          ? items.filter((i) => i.name !== "kit").map((i) => `@hmziq/${i.name}`)
          : item.registryDependencies.map((d) => `@hmziq/${d}`),
      files: item.files.map((file) => ({
        path: `src/${file}`,
        target: `src/components/brand/${file}`,
        type: "registry:file",
      })),
    })),
  };
  writeJson(`${kitRoot}/registry.json`, registry);
  return registry.items.length;
}

const svelteCount = generateSvelte();
const astroCount = generateAstro();
console.log(`Svelte registry: ${svelteCount} items -> packages/brand-svelte/registry.json`);
console.log(`Astro registry:  ${astroCount} items -> packages/brand-astro/registry.json`);
