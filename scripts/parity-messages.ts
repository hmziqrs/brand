import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

type TwinPiece = { name: string; svelteFile: string; astroFile?: string; astro: string; pattern?: boolean };

const MESSAGE_IMPORT = /from\s*["']\$paraglide\/messages\/(brandkit_[a-z0-9_]+)\.js["']/g;
const KIT_IMPORT = /from\s*["']((?:\.{1,2}|\$brand|#brand)\/[^"']+\.(?:svelte|astro|ts|js))["']/g;

type ParsedFile = { messages: readonly string[]; imports: readonly string[] };
type Kit = {
  alias: string;
  dir: string;
  stop: ReadonlySet<string>;
  home?: string;
  fileCache?: Map<string, string | null>;
  parsedCache?: Map<string, ParsedFile | null>;
  targetCache?: Map<string, string | null>;
};

export type TwinMessageContext = {
  svelteDir: string;
  astroDir: string;
  allSvelte: ReadonlySet<string>;
  allAstro: ReadonlySet<string>;
  fileCache: Map<string, string | null>;
  parsedCache: Map<string, ParsedFile | null>;
  targetCache: Map<string, string | null>;
};

const STOCK = /\/(?:ui|starwind)\/[^/]+\//;

function stock(path: string, kit: Kit): boolean {
  const folder = STOCK.exec(path)?.[0];
  return folder !== undefined && !(kit.home ?? "").includes(folder);
}

function readCached(path: string, fileCache?: Map<string, string | null>): string | null {
  if (fileCache?.has(path)) return fileCache.get(path) ?? null;
  const content = existsSync(path) ? readFileSync(path, "utf8") : null;
  fileCache?.set(path, content);
  return content;
}

function parseFile(path: string, kit: Kit): ParsedFile | null {
  if (kit.parsedCache?.has(path)) return kit.parsedCache.get(path) ?? null;
  const source = readCached(path, kit.fileCache);
  if (source === null) {
    kit.parsedCache?.set(path, null);
    return null;
  }
  const messages: string[] = [];
  if (source.includes("$paraglide/messages/")) {
    for (const match of source.matchAll(MESSAGE_IMPORT)) if (match[1]) messages.push(match[1]);
  }
  const imports: string[] = [];
  if (source.includes("from")) {
    for (const match of source.matchAll(KIT_IMPORT)) if (match[1]) imports.push(match[1]);
  }
  const parsed: ParsedFile = { messages, imports };
  kit.parsedCache?.set(path, parsed);
  return parsed;
}

function target(spec: string, from: string, kit: Kit): string | null {
  const key = `${kit.alias}\0${from}\0${spec}`;
  if (kit.targetCache?.has(key)) return kit.targetCache.get(key) ?? null;
  const path = spec.startsWith(`${kit.alias}/`)
    ? join(kit.dir, spec.slice(kit.alias.length + 1))
    : spec.startsWith(".")
      ? resolve(dirname(from), spec)
      : null;
  let found: string | null = null;
  if (path !== null) {
    if (existsSync(path)) found = path;
    else {
      const ts = path.replace(/\.js$/, ".ts");
      if (existsSync(ts)) found = ts;
    }
  }
  kit.targetCache?.set(key, found);
  return found;
}

function collect(path: string, seen: Set<string>, keys: Set<string>, kit: Kit): void {
  if (seen.has(path)) return;
  seen.add(path);
  const parsed = parseFile(path, kit);
  if (parsed === null) return;
  for (const key of parsed.messages) keys.add(key);
  for (const spec of parsed.imports) {
    const next = target(spec, path, kit);
    if (next !== null && next !== kit.home && !kit.stop.has(next) && !stock(next, kit)) {
      collect(next, seen, keys, kit);
    }
  }
}

export function messageKeys(path: string, kit: Kit = { alias: "", dir: dirname(path), stop: new Set() }): Set<string> {
  const keys = new Set<string>();
  collect(path, new Set(), keys, kit);
  return keys;
}

export function createTwinMessageContext(
  root: string,
  roster: readonly TwinPiece[],
  fileCache: Map<string, string | null> = new Map(),
): TwinMessageContext {
  const svelteDir = join(root, "packages/brand-svelte/src/lib");
  const astroDir = join(root, "packages/brand-astro/src");
  const allSvelte = new Set<string>();
  const allAstro = new Set<string>();
  for (const p of roster) {
    allSvelte.add(join(svelteDir, p.svelteFile));
    allAstro.add(join(astroDir, p.astroFile ?? p.svelteFile.replace(/\.svelte$/, ".astro")));
  }
  return {
    svelteDir,
    astroDir,
    allSvelte,
    allAstro,
    fileCache,
    parsedCache: new Map(),
    targetCache: new Map(),
  };
}

export function twinMessageProblems(
  piece: TwinPiece,
  root: string,
  notYet: string,
  roster: readonly TwinPiece[] = [],
  context?: TwinMessageContext,
): string[] {
  if (piece.svelteFile === notYet || piece.astro === notYet || piece.pattern === true) return [];
  const ctx = context ?? createTwinMessageContext(root, roster);
  const svelteFile = join(ctx.svelteDir, piece.svelteFile);
  const astroFile = join(ctx.astroDir, piece.astroFile ?? piece.svelteFile.replace(/\.svelte$/, ".astro"));
  const svelte = messageKeys(svelteFile, {
    alias: "$brand",
    dir: ctx.svelteDir,
    home: svelteFile,
    stop: ctx.allSvelte,
    fileCache: ctx.fileCache,
    parsedCache: ctx.parsedCache,
    targetCache: ctx.targetCache,
  });
  const astro = messageKeys(astroFile, {
    alias: "#brand",
    dir: ctx.astroDir,
    home: astroFile,
    stop: ctx.allAstro,
    fileCache: ctx.fileCache,
    parsedCache: ctx.parsedCache,
    targetCache: ctx.targetCache,
  });
  const onlySvelte = [...svelte].filter((key) => !astro.has(key));
  const onlyAstro = [...astro].filter((key) => !svelte.has(key));
  const problems: string[] = [];
  if (onlySvelte.length)
    problems.push(
      `${piece.name}: the Astro twin does not render message ${onlySvelte.join(", ")} that the Svelte twin does`,
    );
  if (onlyAstro.length)
    problems.push(
      `${piece.name}: the Svelte twin does not render message ${onlyAstro.join(", ")} that the Astro twin does`,
    );
  return problems;
}
