import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export type Driver = { slot?: string; use?: string };
export type Recipe = { need: string; compose: string };
export type Family = {
  family: string;
  primitive: string;
  docs: string | null;
  drivers: Partial<Record<string, Driver>>;
  recipes: Recipe[];
  replaces: string[];
  replacedBy?: Partial<Record<string, string>>;
};
export type Link = { import: string | null };
export type Piece = {
  name: string;
  role: string | null;
  family: string | null;
  job: string | null;
  visual: string | null;
  docs: string | null;
  svelte: Link | null;
  astro: Link | null;
  composes: string[];
};
export type KitParts = { svelte?: readonly string[]; astro?: readonly string[] };
export type KitSlots = { svelte?: readonly string[]; astro?: readonly string[] };
export type CliPieceDetail = {
  props?: readonly string[];
  propsType?: string;
  parts?: KitParts;
  slots?: KitSlots;
  note?: string;
  example?: { svelte?: string; astro?: string };
};
export type Page = { slug: string; title: string; href: string; md: string };
export type PieceUse = { piece: string; page?: undefined; as?: string; for: string };
export type PageUse = { piece?: undefined; page: string; as: string; import: string; for: string };
export type ChoiceUse = PieceUse | PageUse;
export type Choice = {
  job: string;
  needs: readonly string[];
  use: readonly ChoiceUse[];
  rule: string;
  avoid: readonly string[];
};
export type RegistryIndex = {
  choices: readonly Choice[];
  keywords: Readonly<Record<string, readonly string[]>>;
  pieces: Piece[];
  pageSlugs: string[];
};

type RawFamily = {
  family: string;
  primitive: string;
  docs: string | null;
  drivers?: Partial<Record<string, Driver>>;
  recipes?: Recipe[];
  replaces?: string[];
  replacedBy?: Partial<Record<string, string>>;
};
type RawPiece = {
  name: string;
  role?: string;
  family?: string;
  job?: string;
  visual?: string;
  docs?: string;
  s?: string;
  a?: string;
  composes?: string[];
};
type RawIndex = {
  choices: readonly Choice[];
  keywords: Readonly<Record<string, readonly string[]>>;
  pieces: RawPiece[];
  pageSlugs: string[];
};
type RawPieceDetail = {
  props?: readonly string[];
  propsType?: string;
  comp?: 1;
  parts?: KitParts | readonly string[];
  slots?: KitSlots | readonly string[];
  note?: string;
  example?: { svelte?: string; astro?: string };
};

let cachedDataDir: string | undefined;

function resolveDataFile(name: string): string {
  if (cachedDataDir !== undefined) {
    const direct = join(cachedDataDir, name);
    if (existsSync(direct)) return direct;
  }
  const candidates = [
    fileURLToPath(new URL(`./${name}`, import.meta.url)),
    fileURLToPath(new URL(`../${name}`, import.meta.url)),
    fileURLToPath(new URL(`../../dist/${name}`, import.meta.url)),
    fileURLToPath(new URL(`../../../brand-roster/${name}`, import.meta.url)),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      cachedDataDir = dirname(candidate);
      return candidate;
    }
  }
  throw new Error(
    `Missing bundled CLI registry file ${name}. Run \`bun scripts/docs/build.ts\` or \`bun run ensure-built\`.`,
  );
}

function readJson<T>(name: string): T {
  return JSON.parse(readFileSync(resolveDataFile(name), "utf8")) as T;
}

function expandImport(raw: string | undefined, name: string, pkg: string): string | null {
  if (raw === undefined || raw === "") return null;
  if (raw.startsWith("import ")) return raw;
  return `import ${name} from "${pkg}/${raw}"`;
}

function expandKitList(raw: KitParts | readonly string[] | undefined): KitParts | undefined {
  if (raw === undefined) return undefined;
  if (Array.isArray(raw)) return { svelte: raw, astro: raw };
  return raw as KitParts;
}

function expandPropsType(name: string, raw: RawPieceDetail): string | undefined {
  if (raw.propsType !== undefined) return raw.propsType;
  if (raw.props !== undefined && raw.comp !== 1) return `${name}Props`;
  return undefined;
}

let cachedFamilies: Family[] | undefined;
let cachedIndex: RegistryIndex | undefined;
let cachedPieceDetails: Readonly<Record<string, CliPieceDetail>> | undefined;
let cachedPages: Page[] | undefined;
let cachedTypes: Readonly<Record<string, string>> | undefined;
let pieceByLower: Map<string, Piece> | undefined;
let pageUseByLower: Map<string, PageUse> | undefined;
let choiceByUse: Map<string, Choice> | undefined;
let choiceByAvoid: Map<string, Choice> | undefined;
let familyByLower: Map<string, Family> | undefined;
let pageByDocs: Map<string, Page> | undefined;
let pageBySlug: Map<string, Page> | undefined;
let cachedSuggestableNames: { candidate: string; lower: string }[] | undefined;

function indexChoice(
  choice: Choice,
  byPageUse: Map<string, PageUse>,
  byUse: Map<string, Choice>,
  byAvoid: Map<string, Choice>,
): void {
  for (const use of choice.use) {
    if (use.page !== undefined) {
      const lowerAs = use.as.toLowerCase();
      if (!byPageUse.has(lowerAs)) byPageUse.set(lowerAs, use);
      if (!byUse.has(use.page)) byUse.set(use.page, choice);
      if (!byUse.has(use.as)) byUse.set(use.as, choice);
    } else if (!byUse.has(use.piece)) {
      byUse.set(use.piece, choice);
    }
  }
  for (const avoided of choice.avoid) {
    if (!byAvoid.has(avoided)) byAvoid.set(avoided, choice);
  }
}

function ensureIndexMaps(): void {
  if (pieceByLower !== undefined) return;
  const index = registryIndex();
  pieceByLower = new Map();
  for (const piece of index.pieces) {
    const key = piece.name.toLowerCase();
    if (!pieceByLower.has(key)) pieceByLower.set(key, piece);
  }
  pageUseByLower = new Map();
  choiceByUse = new Map();
  choiceByAvoid = new Map();
  for (const choice of index.choices) indexChoice(choice, pageUseByLower, choiceByUse, choiceByAvoid);
}

function ensureFamilyMap(): Map<string, Family> {
  if (familyByLower === undefined) {
    familyByLower = new Map();
    for (const family of registryFamilies()) {
      const key = family.family.toLowerCase();
      if (!familyByLower.has(key)) familyByLower.set(key, family);
    }
  }
  return familyByLower;
}

function ensurePageMaps(): { byDocs: Map<string, Page>; bySlug: Map<string, Page> } {
  if (pageByDocs === undefined || pageBySlug === undefined) {
    pageByDocs = new Map();
    pageBySlug = new Map();
    for (const page of registryPages()) {
      const docsKey = pathOnly(page.href);
      if (!pageByDocs.has(docsKey)) pageByDocs.set(docsKey, page);
      const slugKey = page.slug.toLowerCase();
      if (!pageBySlug.has(slugKey)) pageBySlug.set(slugKey, page);
    }
  }
  return { byDocs: pageByDocs, bySlug: pageBySlug };
}

export function registryFamilies(): Family[] {
  if (cachedFamilies !== undefined) return cachedFamilies;
  const raw = readJson<RawFamily[]>("cli-registry-families.json");
  cachedFamilies = raw.map((family) => ({
    family: family.family,
    primitive: family.primitive,
    docs: family.docs,
    drivers: family.drivers ?? {},
    recipes: family.recipes ?? [],
    replaces: family.replaces ?? [],
    ...(family.replacedBy ? { replacedBy: family.replacedBy } : {}),
  }));
  return cachedFamilies;
}

export function registryIndex(): RegistryIndex {
  if (cachedIndex !== undefined) return cachedIndex;
  const raw = readJson<RawIndex>("cli-registry-index.json");
  cachedIndex = {
    choices: raw.choices,
    keywords: raw.keywords,
    pieces: raw.pieces.map((piece) => ({
      name: piece.name,
      role: piece.role ?? null,
      family: piece.family ?? null,
      job: piece.job ?? null,
      visual: piece.visual ?? null,
      docs: piece.docs ?? null,
      svelte: { import: expandImport(piece.s, piece.name, "@hmziqrs/brand-svelte") },
      astro: { import: expandImport(piece.a, piece.name, "@hmziqrs/brand-astro") },
      composes: piece.composes ?? [],
    })),
    pageSlugs: raw.pageSlugs,
  };
  return cachedIndex;
}

export function registryPieceDetails(): Readonly<Record<string, CliPieceDetail>> {
  if (cachedPieceDetails !== undefined) return cachedPieceDetails;
  const raw = readJson<Record<string, RawPieceDetail>>("cli-registry-pieces.json");
  const out: Record<string, CliPieceDetail> = {};
  for (const [name, detail] of Object.entries(raw)) {
    const propsType = expandPropsType(name, detail);
    const parts = expandKitList(detail.parts);
    const slots = expandKitList(detail.slots);
    out[name] = {
      ...(detail.props !== undefined ? { props: detail.props } : {}),
      ...(propsType !== undefined ? { propsType } : {}),
      ...(parts !== undefined ? { parts } : {}),
      ...(slots !== undefined ? { slots } : {}),
      ...(detail.note !== undefined ? { note: detail.note } : {}),
      ...(detail.example !== undefined ? { example: detail.example } : {}),
    };
  }
  cachedPieceDetails = out;
  return cachedPieceDetails;
}

export function registryPages(): Page[] {
  if (cachedPages !== undefined) return cachedPages;
  cachedPages = readJson<Page[]>("cli-registry-pages.json");
  return cachedPages;
}

export function registryTypes(): Readonly<Record<string, string>> {
  if (cachedTypes !== undefined) return cachedTypes;
  cachedTypes = readJson<Record<string, string>>("cli-registry-types.json");
  return cachedTypes;
}

export const siteOrigin = "https://brand.hmziq.rs";

export function docsUrl(path: string): string {
  return `${siteOrigin}${path}`;
}

export function pieceNamed(name: string): Piece | undefined {
  ensureIndexMaps();
  return pieceByLower?.get(name.toLowerCase());
}

export function isUseNamed(use: ChoiceUse, name: string): boolean {
  return use.page === undefined ? use.piece === name : use.page === name || use.as === name;
}

export function pageUseNamed(name: string): PageUse | undefined {
  ensureIndexMaps();
  return pageUseByLower?.get(name.toLowerCase());
}

export function choiceUsing(name: string): Choice | undefined {
  ensureIndexMaps();
  return choiceByUse?.get(name);
}

export function choiceAvoiding(name: string): Choice | undefined {
  ensureIndexMaps();
  return choiceByAvoid?.get(name);
}

export const usageOf = (use: ChoiceUse): string => (use.page === undefined ? (use.as ?? use.piece) : use.as);

export function avoidNote(name: string): string | null {
  const choice = choiceAvoiding(name);
  if (choice === undefined) return null;
  const instead = [...new Set(choice.use.map(usageOf))].join(" or ");
  return `**Not the one to use.** Use ${instead} instead. ${choice.rule}`;
}

export function primitiveOf(family: Family): Piece | undefined {
  return pieceNamed(family.primitive);
}

export function familyById(id: string): Family | undefined {
  return ensureFamilyMap().get(id.toLowerCase());
}

export function pageForDocs(docs: string): Page | undefined {
  return ensurePageMaps().byDocs.get(pathOnly(docs));
}

export function pageForSlug(slug: string): Page | undefined {
  return ensurePageMaps().bySlug.get(slug.toLowerCase());
}

export function pathOnly(path: string): string {
  return path.replace(/#.*$/, "").replace(/\/?$/, "/");
}

function editDistance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(
        (row[j] ?? 0) + 1,
        (next[j - 1] ?? 0) + 1,
        (row[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    row = next;
  }
  return row[b.length] ?? 0;
}

function isSuggestablePiece(piece: Piece): boolean {
  if (piece.role === "internal" || piece.role === "deprecated") return false;
  return Boolean(piece.docs) || Boolean(piece.svelte?.import) || Boolean(piece.astro?.import);
}

function suggestableNames(): readonly { candidate: string; lower: string }[] {
  if (cachedSuggestableNames !== undefined) return cachedSuggestableNames;
  const index = registryIndex();
  const seen = new Set<string>();
  const out: { candidate: string; lower: string }[] = [];
  const add = (candidate: string) => {
    const lower = candidate.toLowerCase();
    if (seen.has(lower)) return;
    seen.add(lower);
    out.push({ candidate, lower });
  };
  for (const piece of index.pieces) if (isSuggestablePiece(piece)) add(piece.name);
  for (const family of registryFamilies()) add(family.family);
  for (const slug of index.pageSlugs) add(slug);
  cachedSuggestableNames = out;
  return cachedSuggestableNames;
}

export function closestNames(name: string, count = 3): string[] {
  const wanted = name.toLowerCase();
  return suggestableNames()
    .map(({ candidate, lower }) => ({ candidate, distance: editDistance(wanted, lower) }))
    .sort((a, b) => a.distance - b.distance || a.candidate.localeCompare(b.candidate))
    .slice(0, count)
    .map((entry) => entry.candidate);
}
