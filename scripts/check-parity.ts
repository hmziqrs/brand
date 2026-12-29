import { BLOCK_GROUPS } from "../packages/brand-roster/docs.ts";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createTwinMessageContext, twinMessageProblems, type TwinMessageContext } from "./parity-messages.ts";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { isNonEmpty, isRecord, loadRoster, NOT_YET, type Piece } from "./parity-roster.ts";
import { checkRootSurface } from "./parity-roots.ts";
import { blankTemplateLiterals, IMPORT_PATTERN, stripBlockComments, walkFiles } from "./registry-lib.ts";

type Kits = {
  demos: Set<string>;
  demoFolders: Set<string>;
  blockSlugs: Set<string>;
  astroGallery: Set<string>;
  svelteRegistry: Set<string>;
  astroRegistry: Set<string>;
  exportedProps: Set<string>;
  messages: TwinMessageContext;
};

const root = fileURLToPath(new URL("..", import.meta.url));
const at = (rel: string): string => join(root, rel);
const problems: string[] = [];
const fileCache = new Map<string, string | null>();

function readCached(path: string): string {
  if (fileCache.has(path)) return fileCache.get(path) ?? "";
  const content = existsSync(path) ? readFileSync(path, "utf8") : null;
  fileCache.set(path, content);
  return content ?? "";
}

function collectExportedProps(files: readonly string[]): Set<string> {
  const out = new Set<string>();
  for (const file of files) {
    for (const m of readFileSync(file, "utf8").matchAll(/\bexport type ([A-Za-z_]\w*)\b/g)) {
      if (m[1] !== undefined) out.add(m[1]);
    }
  }
  return out;
}

function collectAstroAnchors(): Set<string> {
  const anchors = new Set<string>();
  for (const file of walkFiles(at("boilerplates/astro-app/src/pages/kit"))) {
    if (!file.endsWith(".astro")) continue;
    for (const m of readFileSync(file, "utf8").matchAll(/\bid=\{?['"]piece-([\w-]+)['"]/g)) {
      if (m[1] !== undefined) anchors.add(m[1]);
    }
  }
  return anchors;
}

function collectRegistry(path: string): Set<string> {
  const file = at(path);
  if (!existsSync(file)) return new Set();
  const doc: unknown = JSON.parse(readFileSync(file, "utf8"));
  if (!isRecord(doc) || !Array.isArray(doc.items)) return new Set();
  return new Set(
    doc.items
      .filter(isRecord)
      .map((item) => item.name)
      .filter(isNonEmpty),
  );
}

function checkTwinProps(piece: Piece, props: string): void {
  const twins: readonly [string, string][] = [
    ["Svelte", at(join("packages/brand-svelte/src/lib", piece.svelteFile))],
    ["Astro", at(join("packages/brand-astro/src", piece.astroFile ?? piece.svelteFile.replace(/\.svelte$/, ".astro")))],
  ];
  for (const [kit, path] of twins) {
    const src = readCached(path);
    if (!new RegExp(`\\b${props}\\b`).test(src) || !src.includes("@hmziqrs/brand-core/props"))
      problems.push(`${piece.name}: ${kit} twin does not use ${props} from @hmziqrs/brand-core/props`);
  }
}

const isStock = (piece: Piece): boolean =>
  piece.svelteFile.startsWith("ui/") && (piece.astroFile ?? "").startsWith("starwind/");

function checkProps(piece: Piece, exportedProps: ReadonlySet<string>): void {
  const both = piece.svelteItem !== NOT_YET && piece.astroItem !== NOT_YET;
  if (piece.props === undefined) {
    if (both && !isStock(piece))
      problems.push(
        `${piece.name}: a piece in both kits needs a shared props type in @hmziqrs/brand-core/props ("props" in the roster)`,
      );
    return;
  }
  if (!both) problems.push(`${piece.name}: a props contract needs both twins`);
  if (!exportedProps.has(piece.props))
    problems.push(`${piece.name}: ${piece.props} is not exported from packages/brand-core/src/props.ts or src/props/`);
  checkTwinProps(piece, piece.props);
}

function checkPattern(piece: Piece): void {
  if (piece.pattern !== true) return;
  if (piece.svelteFile !== NOT_YET)
    problems.push(
      `${piece.name}: marked pattern but svelteFile is set; its docs demo is the implementation, so use "not yet"`,
    );
}

function checkSvelteKit(piece: Piece, kits: Kits): void {
  if (piece.pending === "svelte") return;
  if (!existsSync(at(join("packages/brand-svelte/src/lib", piece.svelteFile))))
    problems.push(`${piece.name}: missing from the Svelte kit (${piece.svelteFile})`);
  if (piece.svelteItem !== NOT_YET && !kits.svelteRegistry.has(piece.svelteItem))
    problems.push(`${piece.name}: no Svelte registry item ${piece.svelteItem}`);
}

function checkAstroFile(piece: Piece): void {
  const astroFile = piece.astroFile ?? piece.svelteFile.replace(/\.svelte$/, ".astro");
  if (astroFile === NOT_YET) return;
  if (!existsSync(at(join("packages/brand-astro/src", astroFile))))
    problems.push(`${piece.name}: missing from the Astro kit (${astroFile})`);
}

function checkAstroKit(piece: Piece, kits: Kits): void {
  const asNo = piece.astroItem === NOT_YET;
  if (piece.pending === "astro" || (piece.decision !== undefined && asNo)) return;
  checkAstroFile(piece);
  if (piece.astro !== NOT_YET && !kits.astroGallery.has(piece.astro.replace(/^piece-/, "")))
    problems.push(`${piece.name}: no Astro gallery anchor ${piece.astro}`);
  if (!asNo && !kits.astroRegistry.has(piece.astroItem))
    problems.push(`${piece.name}: no Astro registry item ${piece.astroItem}`);
}

const isAppBlock = (piece: Piece): boolean =>
  piece.group === "app" && (piece.astroFile ?? piece.svelteFile).startsWith("blocks/app/");

const hasReason = (piece: Piece): boolean => piece.pending !== undefined || piece.decision !== undefined;
const hasBothReasons = (piece: Piece): boolean => piece.pending !== undefined && piece.decision !== undefined;

function checkPieceRules(piece: Piece): void {
  const svNo = piece.svelteItem === NOT_YET;
  const asNo = piece.astroItem === NOT_YET;
  if (isAppBlock(piece) && !asNo)
    problems.push(`${piece.name}: an app block cannot have an Astro twin; app UI is Svelte-only`);
  if (svNo !== asNo && !hasReason(piece))
    problems.push(`${piece.name}: in one kit only; add "pending" (port owed) or "decision" (on purpose)`);
  if (hasBothReasons(piece)) problems.push(`${piece.name}: has both "pending" and "decision"; pick one`);
}

const DOCS_PAGE = /^\/docs\/(?:[a-z0-9-]+\/)*([a-z0-9-]+)\/$/;
const BLOCK_PAGE = /^\/blocks\/([a-z0-9-]+)\/$/;

function checkDemos(piece: Piece, demo: { slug: string; name: string }, kits: Kits): void {
  const svelte = `${demo.slug}/${demo.name}.svelte`;
  const astro = `${demo.slug}/${demo.name}.astro`;
  if (!kits.demoFolders.has(demo.slug)) {
    problems.push(`${piece.name}: docs "${piece.docs}" has no demo folder apps/site/src/demos/${demo.slug}/`);
    return;
  }
  if (piece.role === "deprecated") {
    if (!kits.demos.has(svelte) && !kits.demos.has(astro))
      problems.push(`${piece.name}: deprecated docs "${piece.docs}" points at no existing section`);
    return;
  }
  if (!kits.demos.has(svelte))
    problems.push(`${piece.name}: docs "${piece.docs}" has no Svelte demo apps/site/src/demos/${svelte}`);
  if (piece.astroItem !== NOT_YET && !kits.demos.has(astro))
    problems.push(`${piece.name}: docs "${piece.docs}" has no Astro demo apps/site/src/demos/${astro}`);
}

function checkMissingDocs(piece: Piece): void {
  if (piece.role !== "internal") problems.push(`${piece.name}: role ${piece.role} needs a "docs" anchor`);
}

function checkBlockAnchor(piece: Piece, slug: string, kits: Kits): void {
  if (!kits.blockSlugs.has(slug)) problems.push(`${piece.name}: docs "${piece.docs}" names no block in BLOCK_GROUPS`);
}

function checkDocsAnchor(piece: Piece, kits: Kits): void {
  if (piece.docs === undefined) {
    checkMissingDocs(piece);
    return;
  }
  const [path = "", section] = piece.docs.split("#");
  const block = BLOCK_PAGE.exec(path)?.[1];
  const slug = DOCS_PAGE.exec(path)?.[1];
  if (block !== undefined) checkBlockAnchor(piece, block, kits);
  else if (slug !== undefined) checkDemos(piece, { slug, name: section ?? "index" }, kits);
  else problems.push(`${piece.name}: docs "${piece.docs}" is neither a /docs/ page nor a /blocks/ block`);
}

function checkPiece(piece: Piece, roster: readonly Piece[], kits: Kits): void {
  checkRootSurface(piece, root, problems, fileCache);
  problems.push(...twinMessageProblems(piece, root, NOT_YET, roster, kits.messages));
  checkPieceRules(piece);
  checkPattern(piece);
  checkProps(piece, kits.exportedProps);
  checkDocsAnchor(piece, kits);
  if (piece.svelteFile === NOT_YET && piece.pending !== "svelte") return;
  checkSvelteKit(piece, kits);
  checkAstroKit(piece, kits);
}

const APP_IMPORT_DIRS = new Set(["apps/site/src", "boilerplates/astro-app/src", "boilerplates/svelte-app/src"]);
const PARENT_IMPORT_EXEMPT = new Set(["apps/site/src/components/docs/catalog.ts"]);

function isParentRelativeExempt(where: string): boolean {
  return where.includes("/kit/visual/") || where.includes("/paraglide/") || PARENT_IMPORT_EXEMPT.has(where);
}

function checkSpec(spec: string, where: string, dir: string): void {
  if (spec.startsWith("$brand")) {
    problems.push(
      `${where}: imports "${spec}"; use "#brand/<path with extension>" (bun scripts/codemods/brand-imports.ts --root ${dir})`,
    );
    return;
  }
  const kit =
    spec.startsWith("#brand/") ||
    (spec.startsWith("@hmziqrs/brand-astro/") && !spec.startsWith("@hmziqrs/brand-astro/integration"));
  const last = spec.replace(/\?.*$/, "").split("/").pop() ?? "";
  if (kit && !/\.[a-z0-9]+$/i.test(last)) problems.push(`${where}: imports "${spec}" without a file extension`);
}

function checkParentRelative(spec: string, where: string): boolean {
  if (spec !== ".." && !spec.startsWith("../")) return false;
  problems.push(`${where}: imports "${spec}"; use an alias/subpath import instead of parent-relative "../"`);
  return true;
}

type ImportFlags = { brand: boolean; parent: boolean };

function fileImportFlags(file: string, where: string, dir: string): ImportFlags {
  return {
    brand: dir !== "boilerplates/svelte-app/src" && !file.endsWith(".svelte"),
    parent: APP_IMPORT_DIRS.has(dir) && !isParentRelativeExempt(where),
  };
}

function scanImportSpecs(raw: string, target: { where: string; dir: string }, flags: ImportFlags): void {
  for (const m of blankTemplateLiterals(stripBlockComments(raw)).matchAll(IMPORT_PATTERN)) {
    const spec = m.slice(1).find((v) => typeof v === "string" && v !== "");
    if (spec === undefined) continue;
    if (flags.parent && checkParentRelative(spec, target.where)) continue;
    if (flags.brand) checkSpec(spec, target.where, target.dir);
  }
}

function checkFileImports(file: string, dir: string): void {
  const where = file.slice(root.length);
  const flags = fileImportFlags(file, where, dir);
  if (!flags.brand && !flags.parent) return;
  const raw = readCached(file);
  const mightMatch = (flags.brand && raw.includes("brand")) || (flags.parent && raw.includes(".."));
  if (!mightMatch) return;
  scanImportSpecs(raw, { where, dir }, flags);
}

function checkImports(): void {
  const importFiles = /\.(astro|svelte|ts|tsx|js|mjs|mts|css|md|mdx)$/;
  for (const dir of ["packages/brand-astro/src", ...APP_IMPORT_DIRS]) {
    for (const file of walkFiles(at(dir)))
      if (importFiles.test(file) && !file.includes("/node_modules/")) checkFileImports(file, dir);
  }
}

const roster = loadRoster(at("packages/brand-roster/pieces.json"), problems);
const buttonPath = "packages/brand-svelte/src/lib/ui/button/button.svelte";
const button = readFileSync(at(buttonPath), "utf8");
if (!button.includes("data-variant"))
  problems.push(`${buttonPath}: no data-variant; the shadcn CLI reverted the brand change, restore it`);
if (button.includes("translate-y-px"))
  problems.push(`${buttonPath}: translate-y-px is back; the shadcn CLI reverted the brand change, remove it`);
for (const dir of [
  "packages/brand-astro/src/blocks/app",
  "boilerplates/astro-app/src/pages/app",
  "boilerplates/astro-app/src/components/app",
  "boilerplates/astro-app/src/lib/app",
  "boilerplates/astro-app/src/actions",
  "boilerplates/astro-app/src/pages/kit/app.astro",
])
  if (existsSync(at(dir))) problems.push(`${dir}: the Astro kit has no app layer; app UI is Svelte-only`);

const propsDir = at("packages/brand-core/src/props");
const propsFiles = [
  at("packages/brand-core/src/props.ts"),
  ...(existsSync(propsDir)
    ? readdirSync(propsDir)
        .filter((f) => f.endsWith(".ts"))
        .map((f) => join(propsDir, f))
    : []),
];
const demosDir = at("apps/site/src/demos");
const demoFiles = walkFiles(demosDir).map((file) => relative(demosDir, file));
const kits: Kits = {
  demos: new Set(demoFiles),
  demoFolders: new Set(demoFiles.map((file) => dirname(file))),
  blockSlugs: new Set(BLOCK_GROUPS.map((group) => group.slug)),
  astroGallery: collectAstroAnchors(),
  svelteRegistry: collectRegistry("packages/brand-svelte/registry.json"),
  astroRegistry: collectRegistry("packages/brand-astro/registry.json"),
  exportedProps: collectExportedProps(propsFiles),
  messages: createTwinMessageContext(root, roster, fileCache),
};

const seen = new Set<string>();
for (const piece of roster) {
  if (seen.has(piece.name)) problems.push(`${piece.name}: listed twice in the roster`);
  seen.add(piece.name);
  checkPiece(piece, roster, kits);
}
const rosterAnchors = new Set(roster.filter((p) => p.astro !== NOT_YET).map((p) => p.astro.replace(/^piece-/, "")));
for (const anchor of kits.astroGallery)
  if (!rosterAnchors.has(anchor)) problems.push(`Astro gallery anchor ${anchor} is not in the roster`);
checkImports();

if (problems.length > 0) {
  console.error("Pieces out of step between the roster and the kits:");
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}
const byGroup = new Map<string, number>();
for (const p of roster) byGroup.set(p.group, (byGroup.get(p.group) ?? 0) + 1);
const pendingSvelte = roster.filter((p) => p.pending === "svelte").length;
const pendingAstro = roster.filter((p) => p.pending === "astro").length;
console.log(
  `Every piece is in step: ${roster.length} pieces (${[...byGroup].map(([g, n]) => `${n} ${g}`).join(", ")}), ${roster.filter((p) => p.docs !== undefined).length} docs anchors.`,
);
if (pendingSvelte > 0 || pendingAstro > 0)
  console.log(
    `Pending: ${pendingSvelte} Astro-only (Svelte side skipped), ${pendingAstro} Svelte-only (Astro side skipped).`,
  );
console.log(
  `Roster: ${roster.length} pieces: ${roster.filter((p) => p.svelteItem !== NOT_YET && p.astroItem !== NOT_YET).length} shared, ${pendingAstro} pending astro, ${pendingSvelte} pending svelte, ${roster.filter((p) => p.decision !== undefined).length} decided, ${roster.filter((p) => p.pattern === true).length} patterns, ${roster.filter((p) => p.props !== undefined).length} with props.`,
);
