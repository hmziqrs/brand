import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
import { resolveCatalogVersion } from "./fresh-site-lib.ts";
import {
  buildGraph,
  buildItems,
  findCycle,
  kebab,
  npmDependencies,
  readJson,
  REGISTRY_BASE,
  serializeJson,
  walkFiles,
  abs,
  rel,
  type BuildConfig,
  type Graph,
  type Item,
  type Seed,
} from "./registry-lib.ts";

const root = fileURLToPath(new URL("..", import.meta.url));

type Piece = {
  name: string;
  group: string;
  visual?: string;
  svelteFile?: string;
  svelteItem?: string;
  astroFile?: string | null;
  pending?: "svelte" | "astro";
  decision?: string;
};
type PieceSeed = Seed & { piece: Piece };
type StockSeed = Seed & { dir: string; kind: "stock-svelte" | "stock-astro" };
type Label = { kind?: string; group?: string; dir?: string; folder?: string; visual?: string };
type PkgJson = {
  version?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
};

const roster: Piece[] = readJson<{ pieces: Piece[] }>(`${root}/packages/brand-roster/pieces.json`).pieces;
const coreVersion: string = readJson<PkgJson>(`${root}/packages/brand-core/package.json`).version ?? "";
const checkOnly = process.argv.includes("--check");
const stale: string[] = [];
const HOMEPAGE = `${REGISTRY_BASE}/`;

const GROUP_LABEL: Record<string, string> = {
  brand: "Brand piece",
  site: "Site block",
  content: "Content piece",
  app: "App block",
};

function resolveVersions(entries: Record<string, string> | undefined): Record<string, string | undefined> {
  if (!entries) return {};
  return Object.fromEntries(Object.entries(entries).map(([name, spec]) => [name, resolveCatalogVersion(spec, name)]));
}

function versionsFor(pkgPath: string): Record<string, string | undefined> {
  const pkg = readJson<PkgJson>(pkgPath);
  const core = readJson<PkgJson>(`${root}/packages/brand-core/package.json`);
  return {
    ...resolveVersions(pkg.devDependencies),
    ...resolveVersions(pkg.dependencies),
    core: coreVersion,
    three: core.peerDependencies?.three,
  };
}

function pieceSeedsFor(
  kitSrc: string,
  fileOf: (piece: Piece) => string | undefined,
  stockDir: string,
  kit: "svelte" | "astro",
): PieceSeed[] {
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
      if (!existsSync(abs(kitSrc, file))) {
        if (!piece.decision) console.warn(`! ${piece.name}: ${file} missing in this kit; item skipped`);
        return [];
      }
      return [{ name: kebab(piece.name), files: [abs(kitSrc, file)], piece }];
    });
}

function stockSeedsFor(kitSrc: string, stockDir: string, prefix: string): (Seed & { dir: string })[] {
  const stockRoot = `${kitSrc}/${stockDir}`;
  const byDir = new Map<string, string[]>();
  for (const file of walkFiles(stockRoot)) {
    if (isTestFile(file)) continue;
    const dir = rel(stockRoot, file).split("/")[0];
    if (dir === undefined) continue;
    let list = byDir.get(dir);
    if (!list) {
      list = [];
      byDir.set(dir, list);
    }
    list.push(file);
  }
  return [...byDir.keys()].sort().map((dir) => ({ name: `${prefix}${dir}`, dir, files: byDir.get(dir) ?? [] }));
}

const isTestFile = (file: string): boolean => /\.(test|spec)\.[jt]s$/.test(file);

const catchAllName =
  (kitSrc: string) =>
  (file: string): string => {
    const segments = rel(kitSrc, file).split("/").slice(0, -1);
    return segments.reverse().map(kebab).join("-") || "kit-root";
  };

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
    let list = byName.get(name);
    if (!list) {
      list = [];
      byName.set(name, list);
    }
    list.push(file);
  }
  return [...byName].map(([name, files]) => ({ name, files }));
}

function shareLocalHelpers(items: Item[], config: BuildConfig, graph: Graph): Item[] {
  const shipped = new Set(
    [...config.baseSeeds, ...config.pieceSeeds, ...config.stockSeeds, ...(config.finalSeeds ?? [])].flatMap(
      (seed) => seed.files,
    ),
  );
  const owner = new Map<string, string>();
  for (const item of items) for (const file of item.files) owner.set(abs(config.srcRoot, file), item.name);

  const expanded = items.map((item) => {
    const files = new Set(item.files);
    const seen = new Set(item.files.map((file) => abs(config.srcRoot, file)));
    const queue = [...seen];
    for (let cursor = 0; cursor < queue.length; cursor++) {
      const file = queue[cursor];
      const node = file ? graph.get(file) : undefined;
      if (!node) continue;
      for (const next of node.relativeImports) {
        if (seen.has(next) || shipped.has(next) || config.exclude(next)) continue;
        seen.add(next);
        files.add(rel(config.srcRoot, next));
        queue.push(next);
      }
    }
    return { ...item, files: [...files].sort() };
  });

  const settled = expanded.map((item) => {
    const own = new Set(item.files.map((file) => abs(config.srcRoot, file)));
    const registryDependencies = new Set<string>();
    const externals = new Set<string>();
    for (const file of own) {
      const node = graph.get(file);
      if (!node) continue;
      for (const next of node.kitImports) {
        if (own.has(next)) continue;
        const target = owner.get(next);
        if (target && target !== item.name) registryDependencies.add(target);
      }
      for (const external of node.externals) externals.add(external);
    }
    return {
      ...item,
      registryDependencies: [...registryDependencies].sort(),
      dependencies: npmDependencies(externals, config.versions),
    };
  });

  const cycle = findCycle(settled);
  if (cycle) throw new Error(`registry dependency cycle after sharing local helpers: ${cycle.join(" -> ")}`);
  return settled;
}

function describe(kind: string | undefined, info: Label): string {
  switch (kind) {
    case "stock-svelte":
      return `shadcn-svelte's ${info.dir}, vendored with the brand's changes (packages/brand-svelte/README.md).`;
    case "stock-astro":
      return `Starwind UI's ${info.dir}, vendored with the brand's changes (packages/brand-astro/README.md).`;
    case "utils":
      return "The kit's shared utilities: cn() (brand classes configured with setBrandCn()) and styleText(), plus the files every piece imports (the Astro kit's types, base paths and site config).";
    case "kit":
      return "The kit stylesheet and base setup.";
    case "tool":
      return info.visual ?? `Brand tool from the hmziq brand kit.`;
    case "piece":
      if (info.visual) return info.visual;
      if (info.group === "app") return `${GROUP_LABEL.app} from the hmziq brand kit.`;
      return `${(info.group ? GROUP_LABEL[info.group] : undefined) ?? "Piece"} from the hmziq brand kit.`;
    case undefined:
    default:
      return `Files from "${info.folder}" the pieces roster does not list yet; they become their own items when their plan finishes and this script is re-run.`;
  }
}

function labelItems(_items: { name: string }[], pieceSeeds: PieceSeed[], stockSeeds: StockSeed[]): Map<string, Label> {
  const labels = new Map<string, Label>();
  for (const seed of pieceSeeds)
    labels.set(seed.name, {
      kind: seed.piece.svelteFile?.startsWith("tweakers/") ? "tool" : "piece",
      group: seed.piece.group,
      visual: seed.piece.visual,
    });
  for (const seed of stockSeeds) labels.set(seed.name, { kind: seed.kind, dir: seed.dir });
  labels.set("utils", { kind: "utils" });
  labels.set("kit", { kind: "kit" });
  return labels;
}

function emit(path: string, registry: unknown): void {
  const next = serializeJson(registry);
  const same = existsSync(path) && readFileSync(path, "utf8") === next;
  if (!checkOnly) {
    if (!same) writeFileSync(path, next);
  } else if (!same) {
    stale.push(rel(root, path));
  }
}

function generateSvelte(): number {
  const kitRoot = `${root}/packages/brand-svelte`;
  const src = `${kitRoot}/src/lib`;
  const stockSeeds: StockSeed[] = stockSeedsFor(src, "ui", "ui-").map((s) => ({ ...s, kind: "stock-svelte" }));
  const pieceSeeds: PieceSeed[] = pieceSeedsFor(src, (piece) => piece.svelteFile, "ui", "svelte");
  const unshipped = new Set(roster.filter((piece) => piece.svelteItem === "not yet").map((piece) => piece.svelteFile));
  const exclude = (file: string): boolean => isTestFile(file) || unshipped.has(rel(src, file));
  const helperSeeds = folderHelperSeedsFor(
    src,
    new Set(pieceSeeds.flatMap((seed) => seed.files.map((file) => rel(src, file)))),
    exclude,
  );

  const config: BuildConfig = {
    srcRoot: src,
    codeExtensions: [".svelte", ".ts", ".js", ".css"],
    exclude,
    versions: versionsFor(`${kitRoot}/package.json`),
    baseSeeds: [
      { name: "utils", files: [abs(src, "brand-utils.ts")] },
      { name: "direction", files: [abs(src, "direction.svelte.ts")] },
      { name: "hooks-is-mobile", files: [abs(src, "hooks/is-mobile.svelte.ts")] },
      ...helperSeeds,
    ],
    stockSeeds,
    pieceSeeds,
    finalSeeds: [{ name: "kit", files: [abs(src, "styles/kit.css")] }],
    catchAllName: catchAllName(src),
  };
  const graph = buildGraph(config.srcRoot, config);
  const items = shareLocalHelpers(buildItems(config, graph), config, graph);
  const utilsFiles = items.find((item) => item.name === "utils")?.files ?? [];
  if (utilsFiles.length !== 1)
    throw new Error(
      `shadcn-svelte writes every file of the utils item to the utils alias path, so utils must hold brand-utils.ts alone; move ${utilsFiles.filter((file) => file !== "brand-utils.ts").join(", ")} into its own item`,
    );

  const labels = labelItems(items, pieceSeeds, stockSeeds);
  const registry = {
    $schema: "https://shadcn-svelte.com/schema/registry.json",
    name: "hmziq-brand",
    homepage: HOMEPAGE,
    aliases: {
      lib: "$brand",
      ui: "$brand/ui",
      components: "$brand/components",
      utils: "$brand/brand-utils",
      hooks: "$brand/hooks",
    },
    items: items.map((item) => {
      const ui = labels.get(item.name)?.kind === "stock-svelte";
      const outside = ui ? item.files.filter((file) => !file.startsWith("ui/")) : [];
      if (outside.length > 0)
        throw new Error(
          `${item.name} is a registry:ui item, so shadcn-svelte writes every file under the ui alias; move ${outside.join(", ")} into its own item`,
        );
      return {
        name: item.name,
        type: ui ? "registry:ui" : "registry:lib",
        title: item.name,
        description: describe(labels.get(item.name)?.kind, { ...(labels.get(item.name) ?? { folder: item.name }) }),
        dependencies: item.dependencies,
        registryDependencies:
          item.name === "kit"
            ? items.filter((i) => i.name !== "kit").map((i) => `local:${i.name}`)
            : item.registryDependencies.map((d) => `local:${d}`),
        files: item.files.map((file) => ({
          path: `src/lib/${file}`,
          type: "registry:file",
          target: ui ? file.replace(/^ui\//, "") : file,
        })),
      };
    }),
  };
  emit(`${kitRoot}/registry.json`, registry);
  return registry.items.length;
}

function generateAstro(): number {
  const kitRoot = `${root}/packages/brand-astro`;
  const src = `${kitRoot}/src`;
  const stockSeeds: StockSeed[] = stockSeedsFor(src, "starwind", "starwind-").map((s) => ({
    ...s,
    kind: "stock-astro",
  }));
  const pieceSeeds: PieceSeed[] = pieceSeedsFor(
    src,
    (piece) => piece.astroFile ?? piece.svelteFile?.replace(/\.svelte$/, ".astro"),
    "starwind",
    "astro",
  );
  const helperSeeds = folderHelperSeedsFor(
    src,
    new Set(pieceSeeds.flatMap((seed) => seed.files.map((file) => rel(src, file)))),
    () => false,
  );

  const items = buildItems({
    srcRoot: src,
    codeExtensions: [".astro", ".ts", ".js", ".css", ".mjs"],
    exclude: () => false,
    versions: versionsFor(`${kitRoot}/package.json`),
    baseSeeds: [
      {
        name: "utils",
        files: ["brand-utils.ts", "types.ts", "paths.ts", "site.ts"]
          .map((file) => abs(src, file))
          .filter((file) => existsSync(file)),
      },
      ...helperSeeds,
    ],
    stockSeeds,
    pieceSeeds,
    finalSeeds: [
      {
        name: "kit",
        files: ["kit.css", "index.css", "fonts.css", "sources.css"].map((file) => abs(src, `styles/${file}`)),
      },
    ],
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
  emit(`${kitRoot}/registry.json`, registry);
  return registry.items.length;
}

const svelteCount = generateSvelte();
const astroCount = generateAstro();
if (stale.length) {
  console.error(`Out of date: ${stale.join(", ")}. Run: bun run registry:generate`);
  process.exit(1);
}
const outcome = checkOnly ? "up to date" : "written";
console.log(`Svelte registry: ${svelteCount} items, ${outcome}.`);
console.log(`Astro registry: ${astroCount} items, ${outcome}.`);
