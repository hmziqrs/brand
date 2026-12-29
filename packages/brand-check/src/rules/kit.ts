import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import picomatch from "picomatch";
import { blankComments } from "../classes.ts";
import { lineAt } from "../files.ts";
import { inside } from "../markup.ts";
import type { Finding } from "../types.ts";

export type KitMap = { prefixes: [string, string][]; dirs: string[]; keys: Set<string> };

const primitive = /\.(?:svelte|astro|tsx|ts)$/;
const skipped = /\.(?:test|spec)\.|\.d\.ts$/;
const importSpec = /(?:\bfrom\s+|\bimport\s*\(?\s*|@import\s+(?:url\()?\s*)["']([^"']+)["']/g;
const sourceDirective = /@source\s+["']([^"']+)["']/g;
const importDirective = /@import\s+["']([^"']+)["']/g;
const EXTENSIONS = [".svelte", ".ts", ".js", ".astro", ".tsx"];

const lastTwo = (file: string): string => file.split(/[\\/]/).slice(-2).join("/");

function entryKind(
  entry: { isDirectory(): boolean; isFile(): boolean; isSymbolicLink(): boolean },
  path: string,
): "dir" | "file" | null {
  if (entry.isDirectory()) return "dir";
  if (entry.isFile()) return "file";
  if (!entry.isSymbolicLink()) return null;
  try {
    return statSync(path).isDirectory() ? "dir" : "file";
  } catch {
    return null;
  }
}

function primitivesIn(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const name = entry.name;
    if (name.startsWith(".") || name === "node_modules") continue;
    const path = join(dir, name);
    const kind = entryKind(entry, path);
    if (kind === "dir") primitivesIn(path, out);
    else if (kind === "file" && primitive.test(name) && !skipped.test(name)) out.push(path);
  }
  return out;
}

function familyFiles(file: string): string[] {
  const families = JSON.parse(readFileSync(file, "utf8")) as { families?: { primitive?: unknown }[] };
  const primitives = new Set(
    (families.families ?? [])
      .map((family) => family.primitive)
      .filter((name): name is string => typeof name === "string"),
  );
  const roster = join(dirname(file), "pieces.json");
  if (primitives.size === 0 || !existsSync(roster)) return [];
  const data = JSON.parse(readFileSync(roster, "utf8")) as {
    pieces?: { name?: unknown; svelteFile?: unknown; astroFile?: unknown }[];
  };
  return (data.pieces ?? [])
    .filter((piece) => typeof piece.name === "string" && primitives.has(piece.name))
    .flatMap((piece) => [piece.svelteFile, piece.astroFile])
    .filter((path): path is string => typeof path === "string" && primitive.test(path));
}

function rosterFiles(file: string): string[] {
  const data = JSON.parse(readFileSync(file, "utf8")) as { pieces?: { svelteFile?: unknown; astroFile?: unknown }[] };
  return (data.pieces ?? [])
    .flatMap((piece) => [piece.svelteFile, piece.astroFile])
    .filter((path): path is string => typeof path === "string" && primitive.test(path));
}

export function kitMap(entries: readonly string[], cwd: string): KitMap {
  const map: KitMap = { prefixes: [], dirs: [], keys: new Set() };
  for (const entry of entries) {
    const eq = entry.indexOf("=");
    const named = eq > 0 && !/^[./]/.test(entry);
    const dir = resolve(cwd, named ? entry.slice(eq + 1) : entry);
    if (named) map.prefixes.push([entry.slice(0, eq), dir]);
    if (dir.endsWith(".json")) {
      for (const path of [...rosterFiles(dir), ...familyFiles(dir)]) map.keys.add(lastTwo(path));
      continue;
    }
    map.dirs.push(dir);
    for (const path of primitivesIn(dir)) map.keys.add(lastTwo(path));
  }
  map.prefixes.sort((a, b) => b[0].length - a[0].length);
  return map;
}

export function kitShadow(file: string, map: KitMap): Finding[] {
  if (map.keys.size === 0 || map.dirs.some((dir) => inside(dir, file))) return [];
  const name = basename(file);
  if (name.startsWith("index.")) return [];
  const key = lastTwo(file);
  if (!map.keys.has(key)) return [];
  return [
    {
      rule: "kit-shadow",
      file,
      line: 1,
      message: `${key} copies a kit primitive; import it from the kit instead of keeping a local copy`,
      snippet: key,
    },
  ];
}

function resolveFile(base: string, cache?: Map<string, string | null>): string | null {
  if (cache?.has(base)) return cache.get(base) ?? null;
  const stem = base.replace(/\.m?js$/, "");
  const bases = stem === base ? [base] : [base, stem];
  const candidates = [
    base,
    ...bases.flatMap((target) => EXTENSIONS.map((ext) => target + ext)),
    ...EXTENSIONS.map((ext) => join(base, `index${ext}`)),
  ];
  const found = candidates.find((file) => existsSync(file) && statSync(file).isFile()) ?? null;
  cache?.set(base, found);
  return found;
}

function resolveImport(spec: string, from: string, map: KitMap, cache?: Map<string, string | null>): string | null {
  const clean = spec.replace(/[?#].*$/, "");
  if (clean.startsWith(".")) return resolveFile(resolve(dirname(from), clean), cache);
  for (const [prefix, dir] of map.prefixes)
    if (clean === prefix || clean.startsWith(`${prefix}/`))
      return resolveFile(join(dir, clean.slice(prefix.length)), cache);
  return null;
}

const inKit = (file: string, map: KitMap): boolean => map.dirs.some((dir) => inside(dir, file));

function coverage(sheets: readonly string[]): (file: string) => boolean {
  const tests: ((file: string) => boolean)[] = [];
  const seen = new Set<string>();
  const visit = (sheet: string) => {
    if (seen.has(sheet) || !existsSync(sheet)) return;
    seen.add(sheet);
    const text = readFileSync(sheet, "utf8");
    for (const match of text.matchAll(sourceDirective)) {
      const path = resolve(dirname(sheet), match[1] ?? "");
      if (existsSync(path) && statSync(path).isDirectory()) tests.push((file) => inside(path, file));
      else tests.push(picomatch(path));
    }
    for (const match of text.matchAll(importDirective))
      if ((match[1] ?? "").startsWith(".")) visit(resolve(dirname(sheet), match[1] ?? ""));
  };
  for (const sheet of sheets) visit(resolve(sheet));
  return (file) => tests.some((test) => test(file));
}

type Origin = { file: string; line: number; spec: string };

function kitOrigins(files: readonly string[], contents: ReadonlyMap<string, string>, map: KitMap): Map<string, Origin> {
  const origin = new Map<string, Origin>();
  const queue: string[] = [];
  const resolveCache = new Map<string, string | null>();
  const reach = (target: string, at: Origin) => {
    if (origin.has(target)) return;
    origin.set(target, at);
    queue.push(target);
  };
  for (const file of files) {
    if (inKit(file, map)) continue;
    const text = blankComments(file, contents.get(file) ?? "");
    for (const match of text.matchAll(importSpec)) {
      const spec = match[1] ?? "";
      const target = resolveImport(spec, file, map, resolveCache);
      if (target !== null && inKit(target, map)) reach(target, { file, line: lineAt(text, match.index ?? 0), spec });
    }
  }
  for (const next of queue) {
    const at = origin.get(next) as Origin;
    const raw = contents.get(next) ?? readFileSync(next, "utf8");
    const text = blankComments(next, raw);
    for (const match of text.matchAll(importSpec)) {
      const target = resolveImport(match[1] ?? "", next, map, resolveCache);
      if (target !== null && inKit(target, map)) reach(target, at);
    }
  }
  return origin;
}

export function sourcesFindings(
  files: readonly string[],
  contents: ReadonlyMap<string, string>,
  map: KitMap,
  sheets: readonly string[],
): Finding[] {
  if (map.dirs.length === 0 || sheets.length === 0) return [];
  const covered = coverage(sheets);
  const findings: Finding[] = [];
  for (const [target, at] of kitOrigins(files, contents, map))
    if (!covered(target))
      findings.push({
        rule: "sources",
        file: at.file,
        line: at.line,
        message: `${basename(target)} is a kit file no @source in the stylesheet covers; its classes will not be generated`,
        snippet: at.spec,
      });
  return findings;
}
