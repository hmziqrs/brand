import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { buildGraph } from "../registry-lib.ts";
import {
  BLOCK_GROUPS,
  CHOICES,
  cliRegistryData,
  docsPages,
  docsProblems,
  FAMILIES,
  kebab,
  llmsIndex,
  PIECES,
  registryData,
  splitCliRegistry,
  type KitExports,
  type KitParts,
  type KitSlots,
  type PropsTable,
  type Snippets,
} from "../../packages/brand-roster/docs.ts";
import {
  collectLocalTypeDefs,
  CORE_PROPS_FILE,
  createModuleExports,
  propsTable,
  referencedTypes,
  uiComponentProps,
  type ModuleExports,
} from "./props.ts";

const root = fileURLToPath(new URL("../..", import.meta.url));
const svelteRoot = join(root, "packages/brand-svelte/src/lib");
const demosRoot = join(root, "apps/site/src/demos");
const propsPath = join(root, "apps/site/src/data/props.json");
const registryPath = join(root, "packages/brand-roster/registry.json");
const cliRegistryFamiliesPath = join(root, "packages/brand-roster/cli-registry-families.json");
const cliRegistryIndexPath = join(root, "packages/brand-roster/cli-registry-index.json");
const cliRegistryPiecesPath = join(root, "packages/brand-roster/cli-registry-pieces.json");
const cliRegistryPagesPath = join(root, "packages/brand-roster/cli-registry-pages.json");
const cliRegistryTypesPath = join(root, "packages/brand-roster/cli-registry-types.json");
const piecesSchemaPath = join(root, "packages/brand-roster/pieces.schema.json");
const llmsPath = join(root, "apps/site/src/data/llms.txt");
const checkOnly = process.argv.includes("--check");

const isReal = (value: string | undefined): value is string =>
  value !== undefined && value !== "" && value !== "not yet";

const astroRoot = join(root, "packages/brand-astro/src");
const UI_SUBPATH = /^(ui\/[^/]+)\//;
const STARWIND_SUBPATH = /^(starwind\/[^/]+)\//;

const indexExportNames = (source: string): Set<string> => {
  const names = new Set<string>();
  for (const match of source.matchAll(/export\s*\{([^}]*)\}/g)) {
    for (const raw of (match[1] ?? "").split(",")) {
      const item = raw.trim();
      if (item === "" || item.startsWith("type ")) continue;
      const exported = (item.split(/\s+as\s+/).pop() ?? item).trim();
      if (exported !== "") names.add(exported);
    }
  }
  return names;
};

function collectNamedPackageImports(source: string, bindings: Set<string>): void {
  const pattern = /import\s*\{([^}]*)\}\s*from\s*["']([^"']+)["']/g;
  for (const match of source.matchAll(pattern)) {
    const fromPath = match[2] ?? "";
    if (fromPath.startsWith(".")) continue;
    for (const raw of (match[1] ?? "").split(",")) {
      const item = raw.trim();
      if (item === "" || item.startsWith("type ")) continue;
      const parts = item.split(/\s+as\s+/);
      const local = (parts[1] ?? parts[0])?.trim() ?? "";
      if (/^[A-Z]/.test(local)) bindings.add(local);
    }
  }
}

function componentImportsOf(source: string): Set<string> {
  const bindings = new Set<string>();
  const pattern = /import\s+([A-Za-z_]\w*)(?:\s*,\s*\{[^}]*\})?\s+from\s+["']\.\/[^"']+\.(?:svelte|astro)["']/g;
  for (const match of source.matchAll(pattern)) {
    if (match[1]) bindings.add(match[1]);
  }
  collectNamedPackageImports(source, bindings);
  return bindings;
}

type ExportPart = { key: string; exported: string; aliased: boolean };

function parseExportItem(
  raw: string,
  fromPath: string | undefined,
  componentBindings: ReadonlySet<string>,
): ExportPart | undefined {
  const item = raw.trim();
  if (item === "" || item.startsWith("type ")) return undefined;
  const parts = item.split(/\s+as\s+/);
  const local = parts[0]?.trim() ?? "";
  const exported = (parts[1] ?? parts[0])?.trim() ?? "";
  if (!/^[A-Z]/.test(exported)) return undefined;
  if (local === "default") {
    return fromPath !== undefined ? { key: exported, exported, aliased: true } : undefined;
  }
  if (fromPath === undefined && !componentBindings.has(local)) return undefined;
  return { key: local, exported, aliased: parts.length > 1 };
}

function addExportEntry(entry: ExportPart, byKey: Map<string, string>, order: string[]): void {
  if (!byKey.has(entry.key)) {
    order.push(entry.key);
    byKey.set(entry.key, entry.exported);
    return;
  }
  if (entry.aliased) byKey.set(entry.key, entry.exported);
}

function promoteRootPart(parts: string[], preferredRoot: string): string[] {
  const rootIndex = parts.findIndex(
    (name) => name === preferredRoot || name === `${preferredRoot}Root` || name === "Root",
  );
  if (rootIndex > 0) {
    const [rootName] = parts.splice(rootIndex, 1);
    if (rootName) parts.unshift(rootName);
  }
  return parts;
}

function indexPartNames(source: string, preferredRoot: string): string[] {
  const componentBindings = componentImportsOf(source);
  const byKey = new Map<string, string>();
  const order: string[] = [];

  for (const match of source.matchAll(/export\s*\{([^}]*)\}(?:\s*from\s*["']([^"']+)["'])?/g)) {
    const fromPath = match[2];
    if (fromPath !== undefined && !/\.(?:svelte|astro)$/.test(fromPath)) continue;
    for (const raw of (match[1] ?? "").split(",")) {
      const entry = parseExportItem(raw, fromPath, componentBindings);
      if (entry) addExportEntry(entry, byKey, order);
    }
  }
  return promoteRootPart(
    order.map((key) => byKey.get(key) ?? key),
    preferredRoot,
  );
}

function addDestructuredProp(part: string, aliases: Map<string, string>, localProps: Set<string>): void {
  const trimmed = part.trim();
  if (trimmed === "" || trimmed.startsWith("...")) return;
  const withoutDefault = trimmed.split("=")[0]?.trim() ?? "";
  const aliasMatch = /^(?:"([^"]+)"|(\w+))\s*:\s*(\w+)$/.exec(withoutDefault);
  if (aliasMatch) {
    const propName = aliasMatch[1] ?? aliasMatch[2] ?? "";
    const localVar = aliasMatch[3] ?? "";
    if (propName && localVar) {
      aliases.set(localVar, propName);
      localProps.add(localVar);
    }
    return;
  }
  const nameMatch = /^(?:"([^"]+)"|(\w+))$/.exec(withoutDefault);
  const name = nameMatch?.[1] ?? nameMatch?.[2];
  if (name) localProps.add(name);
}

function parseDestructuredProps(destructured: string): {
  aliases: Map<string, string>;
  localProps: Set<string>;
} {
  const aliases = new Map<string, string>();
  const localProps = new Set<string>();
  for (const part of destructured.split(",")) addDestructuredProp(part, aliases, localProps);
  return { aliases, localProps };
}

function collectSnippetTypeSlots(typeAnnotation: string, names: Set<string>): void {
  for (const match of typeAnnotation.matchAll(/(?:"([^"]+)"|(\w+))\s*\??\s*:\s*([^;},\n]+)/g)) {
    const propName = match[1] ?? match[2] ?? "";
    const typeText = match[3] ?? "";
    if (propName === "children" || /\)\[\]/.test(typeText)) continue;
    if (/(?:^|\|\s*)(?:import\("svelte"\)\.)?Snippet\b/.test(typeText.trim())) names.add(propName);
  }
}

function collectRenderedSlots(
  source: string,
  localProps: ReadonlySet<string>,
  localSnippets: ReadonlySet<string>,
  aliases: ReadonlyMap<string, string>,
  names: Set<string>,
): void {
  for (const match of source.matchAll(/\{@render\s+(\w+)\s*(?:\?\.)?\(/g)) {
    const id = match[1] ?? "";
    if (!localProps.has(id) || localSnippets.has(id)) continue;
    const propName = aliases.get(id) ?? id;
    if (propName !== "children" && !/^[A-Z]/.test(propName)) names.add(propName);
  }
}

function svelteSlotsFor(source: string): string[] {
  const localSnippets = new Set([...source.matchAll(/\{#snippet\s+(\w+)/g)].map((match) => match[1] ?? ""));
  const propsMatch = /(?:let|const)\s*\{([\s\S]*?)\}\s*(?::\s*([\s\S]*?))?\s*=\s*\$props\(\)/.exec(source);
  if (!propsMatch) return [];
  const [, destructured = "", typeAnnotation = ""] = propsMatch;
  const { aliases, localProps } = parseDestructuredProps(destructured);
  const names = new Set<string>();
  collectSnippetTypeSlots(typeAnnotation, names);
  collectRenderedSlots(source, localProps, localSnippets, aliases, names);
  return [...names].sort();
}

function astroSlotsFor(source: string): string[] {
  const names = new Set<string>();
  for (const match of source.matchAll(/<slot\b[^>]*\bname\s*=\s*["']([^"']+)["']/g)) {
    const name = match[1];
    if (name && name !== "default") names.add(name);
  }
  for (const match of source.matchAll(/Astro\.slots\.(?:has|render)\(\s*["']([^"']+)["']/g)) {
    const name = match[1];
    if (name && name !== "default") names.add(name);
  }
  const aliasMatch = /const\s+(\w+)\s*=\s*\(\s*\w+\s*:\s*string\s*\)\s*=>\s*Astro\.slots\.has\(/.exec(source);
  if (aliasMatch?.[1]) {
    const helperPattern = new RegExp(`\\b${aliasMatch[1]}\\(\\s*["']([^"']+)["']`, "g");
    for (const match of source.matchAll(helperPattern)) {
      const name = match[1];
      if (name && name !== "default") names.add(name);
    }
  }
  return [...names].sort();
}

const resolvedAstroFile = (piece: (typeof PIECES)[number]): string | undefined =>
  isReal(piece.astroFile)
    ? piece.astroFile
    : piece.astro !== "not yet" && isReal(piece.svelteFile)
      ? piece.svelteFile.replace(/\.svelte$/, ".astro")
      : undefined;

function readIfExists(file: string | undefined, cache: Map<string, string>): string | undefined {
  if (!file || !existsSync(file)) return undefined;
  const cached = cache.get(file);
  if (cached !== undefined) return cached;
  const text = readFileSync(file, "utf8");
  cache.set(file, text);
  return text;
}

function piecePartsEntry(
  piece: (typeof PIECES)[number],
  astroPath: string | undefined,
  cache: Map<string, string>,
): KitParts | undefined {
  const svelteDir = isReal(piece.svelteFile) ? UI_SUBPATH.exec(piece.svelteFile)?.[1] : undefined;
  const starwindDir = astroPath ? STARWIND_SUBPATH.exec(astroPath)?.[1] : undefined;
  const svelteIndex = svelteDir ? readIfExists(join(svelteRoot, svelteDir, "index.ts"), cache) : undefined;
  const starwindIndex = starwindDir ? readIfExists(join(astroRoot, starwindDir, "index.ts"), cache) : undefined;
  const svelteParts = svelteIndex ? indexPartNames(svelteIndex, piece.name) : [];
  const astroParts = starwindIndex ? indexPartNames(starwindIndex, piece.name) : [];
  if (svelteParts.length <= 1 && astroParts.length <= 1) return undefined;
  return {
    ...(svelteParts.length > 1 ? { svelte: svelteParts } : {}),
    ...(astroParts.length > 1 ? { astro: astroParts } : {}),
  };
}

function readCached(path: string, cache: Map<string, string>): string | undefined {
  const cached = cache.get(path);
  if (cached !== undefined) return cached;
  if (!existsSync(path)) return undefined;
  const text = readFileSync(path, "utf8");
  cache.set(path, text);
  return text;
}

function pieceSlotsEntry(
  svelteFile: string | undefined,
  astroFile: string | undefined,
  cache: Map<string, string>,
): KitSlots | undefined {
  const svelteText = svelteFile ? readCached(svelteFile, cache) : undefined;
  const astroText = astroFile ? readCached(astroFile, cache) : undefined;
  const svelteSlots = svelteText !== undefined ? svelteSlotsFor(svelteText) : [];
  const astroSlots = astroText !== undefined ? astroSlotsFor(astroText) : [];
  if (svelteSlots.length === 0 && astroSlots.length === 0) return undefined;
  return {
    ...(svelteSlots.length > 0 ? { svelte: svelteSlots } : {}),
    ...(astroSlots.length > 0 ? { astro: astroSlots } : {}),
  };
}

const kitExports = (moduleExports: ModuleExports): KitExports => {
  const uiRoot = join(svelteRoot, "ui");
  const subpaths = new Map<string, ReadonlySet<string>>(
    readdirSync(uiRoot, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && existsSync(join(uiRoot, entry.name, "index.ts")))
      .map((entry): [string, ReadonlySet<string>] => [
        `ui/${entry.name}`,
        indexExportNames(readFileSync(join(uiRoot, entry.name, "index.ts"), "utf8")),
      ]),
  );
  const indexCache = new Map<string, string>();
  const parts: Record<string, KitParts> = {};
  const slots: Record<string, KitSlots> = {};
  const propEntries: { name: string; file: string }[] = [];

  for (const piece of PIECES) {
    const astroPath = resolvedAstroFile(piece);
    const partEntry = piecePartsEntry(piece, astroPath, indexCache);
    if (partEntry) parts[piece.name] = partEntry;

    const svelteFull = isReal(piece.svelteFile) ? join(svelteRoot, piece.svelteFile) : undefined;
    const astroFull = astroPath ? join(astroRoot, astroPath) : undefined;
    const slotEntry = pieceSlotsEntry(svelteFull, astroFull, indexCache);
    if (slotEntry) slots[piece.name] = slotEntry;

    if (
      piece.props === undefined &&
      piece.role !== "internal" &&
      piece.role !== "deprecated" &&
      svelteFull &&
      existsSync(svelteFull)
    ) {
      propEntries.push({ name: piece.name, file: svelteFull });
    }
  }

  return {
    subpaths,
    svelteFile: (path) => existsSync(join(svelteRoot, path)),
    astroFile: (path) => existsSync(join(astroRoot, path)),
    parts: sortedKeys(parts),
    slots: sortedKeys(slots),
    componentProps: sortedKeys(uiComponentProps(propEntries, CORE_PROPS_FILE, moduleExports)),
  };
};

const sortedKeys = <T>(record: Record<string, T>): Record<string, T> =>
  Object.fromEntries(
    Object.keys(record)
      .sort()
      .map((key) => [key, record[key] as T]),
  );

function composesFor(): Record<string, string[]> {
  const graph = buildGraph(svelteRoot, { codeExtensions: [".svelte", ".ts", ".js"] });
  const owner = new Map<string, string>();
  for (const piece of PIECES) {
    if (!isReal(piece.svelteFile)) continue;
    const file = join(svelteRoot, piece.svelteFile);
    if (!owner.has(file)) owner.set(file, piece.name);
  }
  const composes: Record<string, string[]> = {};
  for (const piece of PIECES) {
    const start = isReal(piece.svelteFile) ? join(svelteRoot, piece.svelteFile) : undefined;
    composes[piece.name] = start && graph.has(start) ? composedBy(graph, owner, start, piece.name) : [];
  }
  return sortedKeys(composes);
}

function composedBy(
  graph: ReturnType<typeof buildGraph>,
  owner: ReadonlyMap<string, string>,
  start: string,
  self: string,
): string[] {
  const found = new Set<string>();
  const seen = new Set<string>([start]);
  const queue = [start];
  for (const current of queue) {
    for (const next of graph.get(current)?.kitImports ?? []) {
      if (seen.has(next)) continue;
      seen.add(next);
      const other = owner.get(next);
      if (other === undefined) queue.push(next);
      else if (other !== self) found.add(other);
    }
  }
  return [...found].sort();
}

function snippetsFor(): Snippets {
  const snippets: Snippets = {};
  for (const page of docsPages()) {
    const dir = join(demosRoot, page.slug);
    if (!existsSync(dir)) continue;
    for (const file of readdirSync(dir).sort()) {
      if (file === "islands.astro" || file === "islands.svelte") continue;
      const match = /^(.+)\.(svelte|astro)$/.exec(file);
      if (!match) continue;
      const [, demo = "", kind = ""] = match;
      const key = `${page.slug}/${demo}`;
      const current = snippets[key] ?? {};
      snippets[key] = { ...current, [kind]: readFileSync(join(dir, file), "utf8") };
    }
  }
  return sortedKeys(snippets);
}

function propsFor(moduleExports: ModuleExports): PropsTable {
  const names = [...PIECES.map((piece) => piece.props), ...FAMILIES.map((family) => family.props)].filter(
    (name): name is string => name !== undefined,
  );
  const { table, missing } = propsTable(names, CORE_PROPS_FILE, moduleExports);
  for (const name of missing) console.warn(`warning: props type ${name} is not exported from brand-core props`);
  return sortedKeys(table);
}

const EXAMPLE_MAX_CHARS = 420;
const EXAMPLE_MAX_LINES = 6;
const EXAMPLE_TAG_ALIASES: Readonly<Record<string, string>> = {
  InputOtp: "InputOTP",
  NavigationMenu: "NavigationMenuRoot",
  ResizablePanelGroup: "ResizablePaneGroup",
  UiMarker: "Marker",
  Sonner: "Toaster",
  UiCommand: "Command",
  ProductVisuals: "TrendChart",
};
const EXAMPLE_FALLBACK_DIRS = [
  { dir: join(root, "boilerplates/svelte-app/src/routes"), kind: "svelte" as const },
  { dir: join(root, "boilerplates/svelte-app/src/lib"), kind: "svelte" as const },
  { dir: join(root, "boilerplates/astro-app/src/pages"), kind: "astro" as const },
];

type RosterPiece = (typeof PIECES)[number];
type TagScanState = { quote: '"' | "'" | undefined; braceDepth: number };

const pieceNameSet = new Set(PIECES.map((piece) => piece.name));
const collidingTags = new Set(Object.values(EXAMPLE_TAG_ALIASES).filter((tag) => pieceNameSet.has(tag)));

const escapeRegex = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function walkFiles(dir: string, ext: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full, ext));
    else if (entry.name.endsWith(ext)) out.push(full);
  }
  return out.sort();
}

function fallbackExamples(): { svelte: string[]; astro: string[] } {
  const readKind = (kind: "svelte" | "astro"): string[] =>
    EXAMPLE_FALLBACK_DIRS.filter((entry) => entry.kind === kind).flatMap((entry) =>
      walkFiles(entry.dir, `.${kind}`).map((file) => readFileSync(file, "utf8")),
    );
  return { svelte: readKind("svelte"), astro: readKind("astro") };
}

function importPathForTag(source: string, tag: string): string | undefined {
  const defaultImport = new RegExp(`import\\s+${escapeRegex(tag)}\\s+from\\s+["']([^"']+)["']`).exec(source);
  if (defaultImport?.[1]) return defaultImport[1];
  for (const match of source.matchAll(/import\s*\{([^}]*)\}\s*from\s*["']([^"']+)["']/g)) {
    const names = (match[1] ?? "").split(",").map((item) =>
      item
        .trim()
        .split(/\s+as\s+/)
        .pop()
        ?.trim(),
    );
    if (names.includes(tag)) return match[2];
  }
  return undefined;
}

function expectedModule(piece: RosterPiece, kind: "svelte" | "astro"): string | undefined {
  if (kind === "svelte") {
    if (!isReal(piece.svelteFile)) return undefined;
    return UI_SUBPATH.exec(piece.svelteFile)?.[1] ?? piece.svelteFile;
  }
  return resolvedAstroFile(piece);
}

function matchesPieceImport(source: string, piece: RosterPiece, tag: string, kind: "svelte" | "astro"): boolean {
  if (!collidingTags.has(tag)) return true;
  const expected = expectedModule(piece, kind);
  if (!expected) return false;
  const imported = importPathForTag(source, tag);
  if (!imported) return false;
  return new RegExp(`(?:^|/)${escapeRegex(expected)}(?:$|/)`).test(imported);
}

function pageSlugsByPiece(): Map<string, string> {
  const map = new Map<string, string>();
  for (const page of docsPages()) {
    for (const piece of page.pieces) map.set(piece.name, page.slug);
  }
  return map;
}

function candidateKeys(piece: RosterPiece, keys: readonly string[], slugs: ReadonlyMap<string, string>): string[] {
  const slug = slugs.get(piece.name);
  const alias = EXAMPLE_TAG_ALIASES[piece.name];
  const collides = collidingTags.has(piece.name) || (alias !== undefined && collidingTags.has(alias));
  if (!slug) return [...keys];
  const pool = collides ? keys.filter((key) => key.startsWith(`${slug}/`)) : [...keys];
  const preferred = `${slug}/${kebab(piece.name)}`;
  return pool.sort((a, b) => (a === preferred ? -1 : b === preferred ? 1 : a.localeCompare(b)));
}

function findFallbackExample(
  piece: RosterPiece,
  fallbacks: { svelte: string[]; astro: string[] },
  current: { svelte?: string; astro?: string } | undefined,
): { svelte?: string; astro?: string } | undefined {
  let svelte = current?.svelte;
  let astro = current?.astro;
  if (!svelte) {
    for (const source of fallbacks.svelte) {
      svelte = extractForPiece(piece, source, "svelte");
      if (svelte) break;
    }
  }
  if (!astro) {
    for (const source of fallbacks.astro) {
      astro = extractForPiece(piece, source, "astro");
      if (astro) break;
    }
  }
  if (!svelte && !astro) return undefined;
  return { ...(svelte ? { svelte } : {}), ...(astro ? { astro } : {}) };
}

function stripDemoBoilerplate(source: string): string {
  const withoutScript = source
    .replace(/^---[\s\S]*?---\s*/, "")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>\s*/g, "")
    .trim();
  return withoutScript;
}

const fitsExample = (snippet: string): boolean =>
  snippet.length <= EXAMPLE_MAX_CHARS && snippet.split("\n").length <= EXAMPLE_MAX_LINES;

function stepTagState(state: TagScanState, ch: string | undefined): "end" | "skip" | "continue" {
  if (state.quote) {
    if (ch === state.quote) state.quote = undefined;
    return ch === "\\" && state.braceDepth > 0 ? "skip" : "continue";
  }
  if (ch === "{") state.braceDepth += 1;
  else if (ch === "}" && state.braceDepth > 0) state.braceDepth -= 1;
  else if (state.braceDepth === 0 && (ch === '"' || ch === "'")) state.quote = ch;
  else if (state.braceDepth === 0 && ch === ">") return "end";
  return "continue";
}

function findOpenTagEnd(source: string): { index: number; selfClosing: boolean } | undefined {
  const state: TagScanState = { quote: undefined, braceDepth: 0 };
  for (let i = 0; i < source.length; i += 1) {
    const action = stepTagState(state, source[i]);
    if (action === "skip") i += 1;
    else if (action === "end") return { index: i, selfClosing: source[i - 1] === "/" };
  }
  return undefined;
}

function pairedUsagePreview(openTag: string, closeTag: string): string | undefined {
  const spaced = `${openTag}\n  ...\n${closeTag}`;
  if (fitsExample(spaced)) return spaced;
  const inline = `${openTag}...${closeTag}`;
  return fitsExample(inline) ? inline : undefined;
}

function extractPairedUsage(rest: string, openEndIndex: number, openTag: string, name: string): string | undefined {
  const closeTag = `</${name}>`;
  const closeIndex = rest.indexOf(closeTag, openEndIndex + 1);
  if (closeIndex === -1) return undefined;
  const full = rest.slice(0, closeIndex + closeTag.length).trim();
  if (fitsExample(full)) return full;
  return pairedUsagePreview(openTag, closeTag);
}

function extractBoundedUsage(rest: string, name: string): string | undefined {
  const openEnd = findOpenTagEnd(rest);
  if (!openEnd) return undefined;
  const openTag = rest.slice(0, openEnd.index + 1).trim();
  if (openEnd.selfClosing) return fitsExample(openTag) ? openTag : undefined;
  return extractPairedUsage(rest, openEnd.index, openTag, name);
}

function extractCompactUsage(source: string, name: string): string | undefined {
  const body = stripDemoBoilerplate(source);
  if (body === "") return undefined;
  const match = new RegExp(`<(${name}(?:\\.[A-Z]\\w*)?)\\b`).exec(body);
  if (!match) return undefined;
  const rest = body.slice(match.index);
  return extractBoundedUsage(rest, match[1] ?? name);
}

function extractForPiece(piece: RosterPiece, source: string, kind: "svelte" | "astro"): string | undefined {
  const alias = EXAMPLE_TAG_ALIASES[piece.name];
  const tags = alias ? [piece.name, alias] : [piece.name];
  for (const tag of tags) {
    if (!matchesPieceImport(source, piece, tag, kind)) continue;
    const extracted = extractCompactUsage(source, tag);
    if (extracted) return extracted;
  }
  return undefined;
}

function findPieceExample(
  piece: RosterPiece,
  snippets: Snippets,
  keys: readonly string[],
): { svelte?: string; astro?: string } | undefined {
  let svelte: string | undefined;
  let astro: string | undefined;
  for (const key of keys) {
    const snippet = snippets[key];
    if (!snippet) continue;
    if (!svelte && snippet.svelte) svelte = extractForPiece(piece, snippet.svelte, "svelte");
    if (!astro && snippet.astro) astro = extractForPiece(piece, snippet.astro, "astro");
    if (svelte && astro) break;
  }
  if (!svelte && !astro) return undefined;
  return { ...(svelte ? { svelte } : {}), ...(astro ? { astro } : {}) };
}

function examplesFor(snippets: Snippets): Record<string, { svelte?: string; astro?: string }> {
  const out: Record<string, { svelte?: string; astro?: string }> = {};
  const keys = Object.keys(snippets).sort();
  const slugs = pageSlugsByPiece();
  const fallbacks = fallbackExamples();
  for (const piece of PIECES) {
    if (piece.role === "internal" || piece.role === "deprecated") continue;
    const demo = findPieceExample(piece, snippets, candidateKeys(piece, keys, slugs));
    const example = demo?.svelte && demo.astro ? demo : findFallbackExample(piece, fallbacks, demo);
    if (example) out[piece.name] = example;
  }
  return sortedKeys(out);
}

const pascal = (name: string): string =>
  name
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");

const demoNames = (folder: string): string[] =>
  readdirSync(join(demosRoot, folder))
    .filter((file) => file.endsWith(".svelte") && file !== "islands.svelte")
    .map((file) => basename(file, ".svelte"))
    .sort();

const islandsSvelteSource = (folder: string): string => {
  const demos = demoNames(folder);
  const imports = demos.map((demo) => `\timport ${pascal(demo)}Demo from "./${demo}.svelte";`);
  const entries = demos.map((demo) => `\t\t${JSON.stringify(demo)}: ${pascal(demo)}Demo,`);
  return [
    '<script lang="ts">',
    '\timport { BitsConfig } from "bits-ui";',
    '\timport type { Component } from "svelte";',
    ...imports,
    "",
    "\tconst demos: Partial<Record<string, Component>> = {",
    ...entries,
    "\t};",
    "",
    "\tlet { demo }: { demo: string } = $props();",
    "\tlet portalTo = $state<HTMLElement>();",
    "\tconst Demo = $derived(demos[demo]);",
    "</script>",
    "",
    '<div bind:this={portalTo} data-portal-target class="contents"></div>',
    "<BitsConfig defaultPortalTo={portalTo}>",
    "\t{#if Demo}",
    "\t\t<Demo />",
    "\t{/if}",
    "</BitsConfig>",
    "",
  ].join("\n");
};

const islandsAstroSource = (): string =>
  [
    "---",
    'import Islands from "./islands.svelte";',
    "const { demo } = Astro.props;",
    "---",
    "<Islands demo={demo} client:visible />",
    "",
  ].join("\n");

const islandsOutputs = (): { path: string; text: string }[] =>
  readdirSync(demosRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) => [
      { path: join(demosRoot, entry.name, "islands.astro"), text: islandsAstroSource() },
      { path: join(demosRoot, entry.name, "islands.svelte"), text: islandsSvelteSource(entry.name) },
    ])
    .sort((a, b) => a.path.localeCompare(b.path));

const hasIndexDemo = (slug: string): boolean =>
  existsSync(join(demosRoot, slug, "index.astro")) || existsSync(join(demosRoot, slug, "index.svelte"));

const isBuiltDocsPage = (page: { slug: string; href: string }): boolean =>
  !page.href.startsWith("/docs/components/") || hasIndexDemo(page.slug);

const demoFileExists = (slug: string, name: string): boolean =>
  existsSync(join(demosRoot, slug, `${name}.astro`)) || existsSync(join(demosRoot, slug, `${name}.svelte`));

const sectionDemoProblems = (): string[] =>
  docsPages().flatMap((page) => {
    if (page.kind === "guide") return [];
    const indexProblems = demoFileExists(page.slug, "index")
      ? []
      : [`${page.slug} page has no index demo apps/site/src/demos/${page.slug}/index.astro or .svelte`];
    const sectionProblems = page.sections.flatMap((section) =>
      demoFileExists(page.slug, section.id)
        ? []
        : [
            `${page.slug} section ${section.id} has no demo apps/site/src/demos/${page.slug}/${section.id}.astro or .svelte`,
          ],
    );
    return [...indexProblems, ...sectionProblems];
  });

const variantDemoProblems = (): string[] =>
  FAMILIES.flatMap((family) => {
    const slug = /^\/docs\/components\/([a-z0-9-]+)\//.exec(family.docs)?.[1];
    if (slug === undefined) return [];
    return Object.keys(family.variants).flatMap((variant) =>
      ["svelte", "astro"].flatMap((kind) =>
        existsSync(join(demosRoot, slug, `${variant}.${kind}`))
          ? []
          : [`${family.family} variant ${variant} has no demo apps/site/src/demos/${slug}/${variant}.${kind}`],
      ),
    );
  });

const piecesSchemaText = (): string => {
  const ids = FAMILIES.map((family) => family.family).sort();
  const indent = " ".repeat(10);
  const list = ids.map((id) => `${indent}  ${JSON.stringify(id)}`).join(",\n");
  return readFileSync(piecesSchemaPath, "utf8").replace(
    /("family": \{\n\s*"description": "[^"\n]*",\n\s*"enum": )\[[^\]]*\]/,
    (_, head: string) => `${head}[\n${list}\n${indent}]`,
  );
};

const blockRegistryOutputs = (registry: ReturnType<typeof registryData>): { path: string; text: string }[] => {
  const blockNames = new Set(BLOCK_GROUPS.flatMap((group) => group.pieces));
  const byName = new Map(registry.pieces.map((piece) => [piece.name, piece] as const));
  const astroImports: string[] = [];
  const astroEntries: string[] = [];
  const svelteImports: string[] = [];
  const svelteEntries: string[] = [];
  for (const name of [...blockNames].sort()) {
    const piece = byName.get(name);
    if (piece?.astro?.file) {
      astroImports.push(`import ${name} from "@hmziqrs/brand-astro/${piece.astro.file}";`);
      astroEntries.push(`  ${name},`);
    }
    if (
      piece?.svelte?.file &&
      (piece.svelte.file.startsWith("components/") || piece.svelte.file.startsWith("blocks/"))
    ) {
      svelteImports.push(`import ${name} from "@hmziqrs/brand-svelte/${piece.svelte.file}";`);
      svelteEntries.push(`  ${name},`);
    }
  }
  const blocksDir = join(root, "apps/site/src/components/blocks");
  return [
    {
      path: join(blocksDir, "kit-astro.ts"),
      text: [
        ...astroImports,
        "",
        "export const astroBlocks: Record<string, unknown> = {",
        ...astroEntries,
        "};",
        "",
      ].join("\n"),
    },
    {
      path: join(blocksDir, "kit-svelte.ts"),
      text: [
        ...svelteImports,
        "",
        "export const svelteBlocks: Record<string, unknown> = {",
        ...svelteEntries,
        "};",
        "",
      ].join("\n"),
    },
  ];
};

const sitePropsFor = (props: PropsTable): PropsTable => {
  const used = new Set(docsPages().flatMap((page) => page.props));
  return Object.fromEntries(Object.entries(props).filter(([name]) => used.has(name)));
};

const compactKitList = (entry: KitParts | KitSlots | undefined): readonly string[] | KitParts | undefined => {
  if (!entry) return undefined;
  if (entry.svelte && entry.astro && JSON.stringify(entry.svelte) === JSON.stringify(entry.astro)) {
    return entry.svelte;
  }
  return entry;
};

const compactPieceDetails = (
  details: Record<string, Record<string, unknown>>,
): Record<string, Record<string, unknown>> =>
  Object.fromEntries(
    Object.entries(details).map(([name, detail]) => {
      const next: Record<string, unknown> = { ...detail };
      if (next.propsType === `${name}Props`) delete next.propsType;
      else if (Array.isArray(next.props) && next.propsType === undefined) next.comp = 1;
      const parts = compactKitList(next.parts as KitParts | undefined);
      if (parts !== undefined) next.parts = parts;
      const slots = compactKitList(next.slots as KitSlots | undefined);
      if (slots !== undefined) next.slots = slots;
      return [name, next];
    }),
  );

const outputs = (): { path: string; text: string }[] => {
  const moduleExports = createModuleExports(CORE_PROPS_FILE);
  const props = propsFor(moduleExports);
  const composes = composesFor();
  const snippets = snippetsFor();
  const baseKit = kitExports(moduleExports);
  const componentFiles = PIECES.filter(
    (piece) => piece.role !== "internal" && piece.role !== "deprecated" && isReal(piece.svelteFile),
  ).map((piece) => join(svelteRoot, piece.svelteFile ?? ""));
  const localTypeDefs = collectLocalTypeDefs(componentFiles);
  const types = sortedKeys(referencedTypes(props, baseKit.componentProps ?? {}, moduleExports, localTypeDefs));
  const examples = examplesFor(snippets);
  const kit: KitExports = { ...baseKit, types, examples };
  const registry = registryData(composes, props, snippets, kit);
  const cliRegistry = splitCliRegistry(cliRegistryData(composes, props, snippets, kit, registry));
  const { families, keywords, pieces, pageSlugs } = cliRegistry.index;
  const compactedPieces = compactPieceDetails(cliRegistry.details.pieceDetails ?? {});
  return [
    { path: propsPath, text: JSON.stringify(sitePropsFor(props), null, 2) + "\n" },
    { path: registryPath, text: JSON.stringify(registry, null, 2) + "\n" },
    { path: cliRegistryFamiliesPath, text: JSON.stringify(families) + "\n" },
    { path: cliRegistryIndexPath, text: JSON.stringify({ keywords, pieces, pageSlugs, choices: CHOICES }) + "\n" },
    { path: cliRegistryPiecesPath, text: JSON.stringify(compactedPieces) + "\n" },
    { path: cliRegistryPagesPath, text: JSON.stringify(cliRegistry.details.pages) + "\n" },
    { path: cliRegistryTypesPath, text: JSON.stringify(cliRegistry.details.types ?? {}) + "\n" },
    { path: piecesSchemaPath, text: piecesSchemaText() },
    { path: llmsPath, text: llmsIndex(isBuiltDocsPage) },
    ...blockRegistryOutputs(registry),
    ...islandsOutputs(),
  ];
};

const written = outputs();
const stale = written.filter(({ path, text }) => !existsSync(path) || readFileSync(path, "utf8") !== text);

for (const problem of docsProblems()) console.warn(`warning: ${problem}`);

if (checkOnly) {
  const failures = [
    ...stale.map(({ path }) => `${relative(root, path)} is out of date: run bun run docs:generate`),
    ...variantDemoProblems(),
    ...sectionDemoProblems(),
  ];
  if (failures.length > 0) {
    for (const failure of failures) console.error(failure);
    process.exit(1);
  }
  console.log("docs data is up to date.");
} else {
  for (const { path, text } of stale) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
    console.log(`wrote ${relative(root, path)}`);
  }
  console.log(`docs: ${docsPages().length} pages, ${PIECES.length} pieces, ${FAMILIES.length} families.`);
}
