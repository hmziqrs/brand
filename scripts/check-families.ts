import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { docsPages } from "../packages/brand-roster/docs.ts";
import { KEYWORDS } from "../packages/brand-roster/keywords.ts";

export interface Family {
  family: string;
  primitive: string;
  drivers?: Record<string, unknown>;
  recipes?: { need?: string; compose: string }[];
  replaces?: string[];
}

export interface Piece {
  name: string;
  svelteFile?: string;
  role?: string;
  family?: string;
  job?: string;
}

export interface Choice {
  job: string;
  needs: string[];
  use: { piece?: string; page?: string }[];
  avoid: string[];
}

export interface Roster {
  families: Family[];
  pieces: Piece[];
  exported: ReadonlySet<string>;
}

const leadingName = /^([A-Z][A-Za-z0-9]*)\b/;
const driverPhrase = /\b([A-Z][A-Za-z0-9]*)((?:\s+(?![A-Z]|driver=)[^\s()]+)*)\s+driver=([\w-]+)/g;

function recipeProblems(
  family: Family,
  compose: string,
  byName: ReadonlyMap<string, Piece>,
  byFamily: ReadonlyMap<string, Family>,
): string[] {
  const problems: string[] = [];
  const head = leadingName.exec(compose)?.[1];
  if (head === undefined) problems.push(family.family + ': recipe "' + compose + '" names no piece');
  else if (!byName.has(head)) problems.push(family.family + ': recipe "' + compose + '" names unknown piece ' + head);
  for (const [, name = "", , driver = ""] of compose.matchAll(driverPhrase)) {
    const piece = byName.get(name);
    if (piece === undefined) {
      problems.push(
        family.family + ': recipe "' + compose + '" names unknown piece ' + name + " before driver=" + driver,
      );
      continue;
    }
    const owner = piece.family === undefined ? undefined : byFamily.get(piece.family);
    if (owner?.drivers === undefined || !Object.hasOwn(owner.drivers, driver))
      problems.push(
        family.family +
          ': recipe "' +
          compose +
          '" uses driver=' +
          driver +
          " on " +
          name +
          ", which " +
          (owner === undefined ? "has no family" : "family " + owner.family + " does not define"),
      );
  }
  return problems;
}

function primitiveProblems(family: Family, byName: ReadonlyMap<string, Piece>): string[] {
  const primitive = byName.get(family.primitive);
  if (primitive?.role === "primitive" && primitive.family === family.family) return [];
  return [
    family.family +
      ": primitive " +
      family.primitive +
      ' is not a pieces.json piece with role "primitive" and family "' +
      family.family +
      '"',
  ];
}

export function familyProblems({ families, pieces, exported }: Roster): string[] {
  const byName = new Map(pieces.map((piece) => [piece.name, piece] as const));
  const byFamily = new Map(families.map((family) => [family.family, family] as const));
  const problems = families.flatMap((family) => [
    ...primitiveProblems(family, byName),
    ...(family.replaces ?? [])
      .filter((name) => exported.has(name) && byName.get(name)?.role !== "deprecated")
      .map(
        (name) =>
          family.family +
          ": " +
          name +
          ' is replaced by this family but still exported from a barrel; set role "deprecated" with replacedBy in pieces.json',
      ),
    ...(family.recipes ?? []).flatMap((recipe) => recipeProblems(family, recipe.compose, byName, byFamily)),
  ]);
  for (const piece of pieces) {
    if (piece.role !== "internal" && piece.family === undefined && piece.job === undefined)
      problems.push(piece.name + ": not internal, so it needs a family or a job in pieces.json");
  }
  const primitivesByFamily = new Map<string, string[]>();
  for (const piece of pieces) {
    if (piece.role !== "primitive" || piece.family === undefined) continue;
    primitivesByFamily.set(piece.family, [...(primitivesByFamily.get(piece.family) ?? []), piece.name]);
  }
  for (const [family, names] of primitivesByFamily) {
    if (names.length > 1)
      problems.push(
        family +
          ": " +
          names.length +
          ' pieces share it with role "primitive" (' +
          names.join(", ") +
          "); one family has one primitive",
      );
  }
  return problems;
}

const root = fileURLToPath(new URL("..", import.meta.url));

function pascalStem(file: string): string {
  return basename(file)
    .replace(/\.(svelte|astro)$/, "")
    .replace(/(^|-)([a-z0-9])/g, (_, __, ch: string) => ch.toUpperCase());
}

function collectKitExports(dir: string, out: Set<string>): void {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) collectKitExports(full, out);
    else if (entry.name.endsWith(".svelte") || entry.name.endsWith(".astro")) out.add(pascalStem(entry.name));
  }
}

let cachedFamiliesDoc: { families: Family[]; choices: Choice[] } | undefined;

function readFamiliesDoc(): { families: Family[]; choices: Choice[] } {
  cachedFamiliesDoc ??= JSON.parse(readFileSync(join(root, "packages/brand-roster/families.json"), "utf8")) as {
    families: Family[];
    choices: Choice[];
  };
  return cachedFamiliesDoc;
}

export function loadRoster(): Roster {
  const families = readFamiliesDoc().families;
  const pieces = (
    JSON.parse(readFileSync(join(root, "packages/brand-roster/pieces.json"), "utf8")) as {
      pieces: Piece[];
    }
  ).pieces;
  const exported = new Set<string>();
  for (const dir of [
    "packages/brand-svelte/src/lib/components",
    "packages/brand-svelte/src/lib/blocks",
    "packages/brand-astro/src/components",
    "packages/brand-astro/src/blocks",
  ]) {
    collectKitExports(join(root, dir), exported);
  }
  return { families, pieces, exported };
}

export function loadChoices(): Choice[] {
  return readFamiliesDoc().choices;
}

function keywordKeyProblem(
  key: string,
  byName: ReadonlyMap<string, Piece>,
  byPrimitive: ReadonlyMap<string, Family>,
): string | null {
  const driverMatch = /^(\w+) driver=([\w-]+)$/.exec(key);
  if (driverMatch) {
    const primitive = driverMatch[1] ?? "";
    const driver = driverMatch[2] ?? "";
    const family = byPrimitive.get(primitive);
    if (family === undefined) return `keywords: "${key}" names unknown family primitive ${primitive}`;
    if (!Object.hasOwn(family.drivers ?? {}, driver))
      return `keywords: "${key}" names unknown driver "${driver}" on ${primitive}`;
    return null;
  }
  const piece = byName.get(key);
  if (piece === undefined) return `keywords: "${key}" does not exist in pieces.json`;
  if (piece.role === "internal" || piece.role === "deprecated")
    return `keywords: "${key}" has role "${piece.role}" and should not be indexed`;
  return null;
}

function keywordTermProblems(key: string, terms: readonly string[]): string[] {
  const problems: string[] = [];
  if (terms.length === 0) problems.push(`keywords: "${key}" has an empty keyword list`);
  const seen = new Set<string>();
  for (const term of terms) {
    const trimmed = term.trim().toLowerCase();
    if (trimmed === "" || trimmed !== term)
      problems.push(`keywords: "${key}" term "${term}" must be lowercase and trimmed`);
    if (seen.has(trimmed)) problems.push(`keywords: "${key}" repeats term "${term}"`);
    seen.add(trimmed);
  }
  return problems;
}

export function keywordProblems(
  keywords: Readonly<Record<string, readonly string[]>>,
  roster: Pick<Roster, "families" | "pieces">,
): string[] {
  const problems: string[] = [];
  const byName = new Map(roster.pieces.map((piece) => [piece.name, piece] as const));
  const byPrimitive = new Map(roster.families.map((family) => [family.primitive, family] as const));
  for (const [key, terms] of Object.entries(keywords)) {
    const keyIssue = keywordKeyProblem(key, byName, byPrimitive);
    if (keyIssue !== null) problems.push(keyIssue);
    problems.push(...keywordTermProblems(key, terms));
  }
  return problems;
}

export function choiceProblems(choices: readonly Choice[], pieces: readonly Piece[]): string[] {
  const names = new Set(pieces.filter((piece) => piece.role !== "deprecated").map((piece) => piece.name));
  const chosen = new Set(choices.flatMap((choice) => choice.use.flatMap((use) => use.piece ?? [])));
  const pages = new Set(docsPages().map((page) => page.slug));
  const owners = new Map<string, string>();
  return choices.flatMap((choice) => {
    const listed = [...choice.use.flatMap((use) => use.piece ?? []), ...choice.avoid];
    const problems = [
      ...listed.filter((name) => !names.has(name)).map((name) => `choices: ${choice.job} names unknown piece ${name}`),
      ...choice.use
        .flatMap((use) => use.page ?? [])
        .filter((slug) => !pages.has(slug))
        .map((slug) => `choices: ${choice.job} names unknown docs page ${slug}`),
    ];
    for (const name of choice.avoid)
      if (chosen.has(name)) problems.push(`choices: ${choice.job} avoids ${name}, which another choice uses`);
    for (const need of choice.needs) {
      const owner = owners.get(need);
      if (owner !== undefined) problems.push(`choices: "${need}" belongs to both ${owner} and ${choice.job}`);
      owners.set(need, choice.job);
    }
    return problems;
  });
}

const brandImport = /\bimport\b(?!\s+type\b)\s*(?:\(\s*|([^"'()]*?)\bfrom\s*)["'][#$]brand\/([^"']+)["']/g;
const withoutExtension = (path: string): string => path.replace(/\.\w+$/, "");

export function starterProblems(files: ReadonlyMap<string, string>, choices: Choice[], pieces: Piece[]): string[] {
  const avoided = new Set(choices.flatMap((choice) => choice.avoid));
  const rejected = pieces
    .filter((piece) => avoided.has(piece.name))
    .map((piece) => ({
      piece,
      stem: piece.svelteFile !== undefined ? withoutExtension(piece.svelteFile) : undefined,
      nameRe: new RegExp(`\\b${piece.name}\\b`),
    }));
  return [...files].flatMap(([file, source]) =>
    [...source.matchAll(brandImport)].flatMap(([, clause = "", path = ""]) => {
      const barePath = withoutExtension(path);
      return rejected
        .filter((entry) => entry.stem === barePath || entry.nameRe.test(clause))
        .map(({ piece }) => `${file} uses ${piece.name}, which packages/brand-roster/families.json says not to use`);
    }),
  );
}

export function loadStarterFiles(): Map<string, string> {
  const files = new Bun.Glob("boilerplates/*/src/**/*.{astro,svelte,ts}").scanSync({ cwd: root });
  return new Map(
    [...files]
      .filter((file) => !/\/(kit|paraglide)\//.test(file))
      .sort()
      .map((file) => [file, readFileSync(join(root, file), "utf8")]),
  );
}

if (import.meta.main) {
  const roster = loadRoster();
  const choices = loadChoices();
  const problems = [
    ...familyProblems(roster),
    ...keywordProblems(KEYWORDS, roster),
    ...choiceProblems(choices, roster.pieces),
    ...starterProblems(loadStarterFiles(), choices, roster.pieces),
  ];
  if (problems.length > 0) {
    console.error("check:families: " + problems.length + " problem(s) in packages/brand-roster and the starters");
    for (const problem of problems) console.error("  " + problem);
    process.exit(1);
  }
  console.log("check:families ok: " + roster.families.length + " families, " + roster.pieces.length + " pieces");
}
