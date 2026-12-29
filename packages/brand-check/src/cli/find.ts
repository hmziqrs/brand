import { parseArgs } from "node:util";
import { usageError, type Command } from "./command.ts";
import { parseFramework, type Framework } from "./framework.ts";
import {
  avoidNote,
  choiceAvoiding,
  closestNames,
  docsUrl,
  pageForSlug,
  pieceNamed,
  primitiveOf,
  registryFamilies,
  registryIndex,
  registryPieceDetails,
  usageOf,
  type Choice,
  type Family,
  type PageUse,
  type Piece,
  type Recipe,
} from "./registry.ts";

export const findUsage = `Usage: hmziq-brand find <need> [options]

Finds the primitive and driver for a UI need in the bundled registry. Matches
curated keywords, component and family names, replaced names, recipes, drivers,
visuals and jobs. Prints the top 3 matches, each with its recipe, imports and docs URL.
When the brand has one answer for the need (posts, changelog, FAQ, cards, hero, section
headings, materials, glass, closing call to action), prints only that answer, marked USE, with its rule.
A need that names a piece not to use gets a warning and the piece to use instead.

Options:
  --framework <svelte|astro|all>  filter imports to one framework (auto-detected)
  --compact                       print one compact line per match (groups sibling drivers)
  --list                          print one-line inventory rows (up to 10)
  --limit <n>                     override result count limit
  --need <query>                  search multiple needs in one call (repeatable)
  --with-props                    include compact props inline
  --json                          print the matches as compact JSON
  -h, --help                      show this

Exit 1 when nothing matches.`;

const stopWords = new Set([
  "a",
  "an",
  "and",
  "build",
  "component",
  "create",
  "element",
  "for",
  "get",
  "how",
  "i",
  "in",
  "like",
  "make",
  "my",
  "need",
  "of",
  "page",
  "screen",
  "section",
  "the",
  "to",
  "ui",
  "view",
  "want",
  "with",
]);
const forbiddenStock = new Set(["Badge", "Tabs", "Alert", "Empty", "Sonner"]);
const minimumScore = 3;
const defaultLimit = 3;
const listLimit = 10;

type Entry = {
  label: string;
  primitive: Piece | null;
  replaces: string[];
  driver: string | null;
  recipe: string | null;
  score: number;
};

type Match = {
  title: string;
  name: string;
  replaces: string[];
  driver: string | null;
  recipe: string | null;
  svelte: string | null;
  astro: string | null;
  docs: string | null;
  props?: readonly string[];
  score: number;
  use?: string;
  rule?: string;
  warning?: string;
};

function stem(word: string): string {
  if (word.length <= 3) return word;
  if (word.endsWith("ies") && word.length > 4) return `${word.slice(0, -3)}y`;
  if (word.endsWith("es") && /(?:s|x|z|ch|sh)es$/.test(word)) return word.slice(0, -2);
  if (word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

function rawWords(text: string): string[] {
  return text
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word !== "");
}

function words(text: string): string[] {
  const split = rawWords(text);
  const out = new Set<string>();
  for (const word of split) {
    out.add(word);
    out.add(stem(word));
  }
  const joined = text.toLowerCase().replace(/[^a-z0-9]+/g, "");
  if (joined !== "" && split.length > 1) {
    out.add(joined);
    out.add(stem(joined));
  }
  for (let i = 0; i + 1 < split.length; i++) {
    const pair = `${split[i]}${split[i + 1]}`;
    out.add(pair);
    out.add(stem(pair));
  }
  return [...out];
}

function queryWords(need: string): string[] {
  const all = rawWords(need);
  return all.filter((word) => !stopWords.has(word));
}

function normalizedPhrase(text: string): string {
  return rawWords(text).join(" ");
}

type QueryToken = { raw: string; stemmed: string };
type CompiledQuery = {
  needNorm: string;
  needQuery: string;
  phraseNeedle: string;
  tokens: readonly QueryToken[];
  expanded: readonly string[];
};

function compileQuery(rawNeed: string, query: readonly string[]): CompiledQuery {
  const tokens: QueryToken[] = query.map((raw) => ({ raw, stemmed: stem(raw) }));
  const expanded: string[] = [];
  for (const token of tokens) {
    expanded.push(token.raw);
    if (token.stemmed !== token.raw) expanded.push(token.stemmed);
  }
  const needQuery = query.join(" ");
  return {
    needNorm: normalizedPhrase(rawNeed),
    needQuery,
    phraseNeedle: query.length > 1 ? ` ${needQuery} ` : "",
    tokens,
    expanded,
  };
}

function tokenScoreCompiled(token: QueryToken, fieldWords: readonly string[], weight: number): number {
  let best = 0;
  for (const word of fieldWords) {
    if (word === token.raw || word === token.stemmed) return weight;
    if (token.raw.length >= 3 && (word.startsWith(token.raw) || word.startsWith(token.stemmed))) best = weight / 2;
  }
  return best;
}

function tokenScore(query: string, fieldWords: readonly string[], weight: number): number {
  return tokenScoreCompiled({ raw: query, stemmed: stem(query) }, fieldWords, weight);
}

const wordsCache = new Map<string, { fieldWords: readonly string[]; phrase: string }>();

function fieldTokens(text: string): { fieldWords: readonly string[]; phrase: string } {
  const hit = wordsCache.get(text);
  if (hit !== undefined) return hit;
  const split = rawWords(text);
  const out = new Set<string>();
  for (const word of split) {
    out.add(word);
    out.add(stem(word));
  }
  const joined = split.join("");
  if (joined !== "" && split.length > 1) {
    out.add(joined);
    out.add(stem(joined));
  }
  for (let i = 0; i + 1 < split.length; i++) {
    const pair = `${split[i]}${split[i + 1]}`;
    out.add(pair);
    out.add(stem(pair));
  }
  const entry = { fieldWords: [...out], phrase: ` ${split.join(" ")} ` };
  wordsCache.set(text, entry);
  return entry;
}

function textScore(q: CompiledQuery, text: string | null | undefined, weight: number): number {
  if (text === null || text === undefined || text === "") return 0;
  const { fieldWords, phrase } = fieldTokens(text);
  let score = 0;
  for (const token of q.tokens) score += tokenScoreCompiled(token, fieldWords, weight);
  if (q.phraseNeedle !== "" && phrase.includes(q.phraseNeedle)) score += weight * 2;
  return score;
}

const keywordCache = new Map<string, { termNorm: string; termTokens: readonly string[] }>();

function compiledKeyword(term: string): { termNorm: string; termTokens: readonly string[] } {
  const hit = keywordCache.get(term);
  if (hit !== undefined) return hit;
  const entry = { termNorm: normalizedPhrase(term), termTokens: queryWords(term) };
  keywordCache.set(term, entry);
  return entry;
}

function keywordsScore(q: CompiledQuery, keywords: readonly string[] | undefined): number {
  if (keywords === undefined || keywords.length === 0) return 0;
  let best = 0;
  for (const term of keywords) {
    const { termNorm, termTokens } = compiledKeyword(term);
    if (termNorm === "") continue;
    if (termNorm === q.needNorm || termNorm === q.needQuery) return 24;
    if (q.needNorm.includes(termNorm) && termNorm.includes(" ")) {
      best = Math.max(best, 20);
      continue;
    }
    if (termTokens.length <= 1) {
      best = Math.max(best, textScore(q, term, 8));
      continue;
    }
    let matched = 0;
    for (const token of termTokens) if (tokenScore(token, q.expanded, 1) > 0) matched++;
    if (matched === termTokens.length) best = Math.max(best, 18);
    else if (matched >= 2) best = Math.max(best, matched * 6);
  }
  return best;
}

const needWords = (need: string): string[] => {
  const kept = queryWords(need);
  return (kept.length > 0 ? kept : rawWords(need)).map(stem);
};

function choiceFit(wanted: readonly string[], need: string): number {
  const needed = needWords(need);
  if (!needed.every((word) => wanted.includes(word))) return 0;
  return needed.length > 1 || wanted.length === 1 ? needed.length : 0;
}

function choiceFor(need: string): Choice | undefined {
  const wanted = needWords(need);
  let best: Choice | undefined;
  let bestFit = 0;
  for (const choice of registryIndex().choices) {
    const fit = Math.max(...choice.needs.map((candidate) => choiceFit(wanted, candidate)));
    if (fit <= bestFit) continue;
    best = choice;
    bestFit = fit;
  }
  return best;
}

const joinedWords = (text: string): string => rawWords(text).join("");

function avoidedPiece(need: string): string | undefined {
  const { choices } = registryIndex();
  if (choices.some((choice) => choice.needs.includes(need.trim()))) return undefined;
  const wanted = joinedWords(need);
  return choices.flatMap((choice) => choice.avoid).find((name) => joinedWords(name) === wanted);
}

function pageMatch(use: PageUse, framework: Framework): Match {
  const page = pageForSlug(use.page);
  return {
    title: use.as,
    name: use.as,
    replaces: [],
    driver: null,
    recipe: `bunx hmziq-brand show ${use.as}`,
    svelte: framework === "astro" ? null : use.import,
    astro: framework === "svelte" ? null : use.import,
    docs: page ? docsUrl(page.href) : null,
    score: 100,
  };
}

function choiceMatches(choice: Choice, framework: Framework, withProps: boolean): Match[] {
  return choice.use.flatMap((use) => {
    if (use.page !== undefined) return [{ ...pageMatch(use, framework), use: use.for, rule: choice.rule }];
    const primitive = pieceNamed(use.piece) ?? null;
    const entry = { label: usageOf(use), primitive, replaces: [], driver: null, recipe: null, score: 100 };
    if (!supportsFramework(entry, framework)) return [];
    return [{ ...toMatch(entry, framework, withProps), use: use.for, rule: choice.rule }];
  });
}

function driverFor(family: Family, piece: Piece): string | null {
  const visual = words(piece.visual ?? "");
  const inferred = Object.entries(family.drivers).find(
    ([, driver]) => driver?.slot !== undefined && visual.includes(driver.slot.toLowerCase()),
  );
  return inferred?.[0] ?? null;
}

function driverForReplaced(family: Family, name: string): string | null {
  const named = family.replacedBy?.[name]?.match(/driver=([\w-]+)/)?.[1];
  if (named !== undefined && Object.hasOwn(family.drivers, named)) return named;
  const replaced = pieceNamed(name);
  return replaced === undefined ? null : driverFor(family, replaced);
}

function bestRecipe(q: CompiledQuery, recipes: readonly Recipe[]): { compose: string | null; score: number } {
  let best = { compose: recipes[0]?.compose ?? null, score: 0 };
  for (const recipe of recipes) {
    const score = textScore(q, recipe.need, 5) + textScore(q, recipe.compose, 3);
    if (score > best.score) best = { compose: recipe.compose, score };
  }
  return best;
}

function roleBonus(piece: Piece | null): number {
  if (piece === null) return 0;
  if (piece.job === "app/table-part" || piece.job === "app/row-selection") return -1;
  if (piece.role === "primitive") return 3;
  if (piece.role === "recipe") return 2;
  if (piece.role === "block") return 1;
  return 0;
}

function familyEntries(q: CompiledQuery, family: Family): Entry[] {
  const primitive = primitiveOf(family) ?? null;
  const mapping = new Map<string | null, string[]>();
  for (const name of family.replaces) {
    const driver = driverForReplaced(family, name);
    mapping.set(driver, [...(mapping.get(driver) ?? []), name]);
  }
  const keys: (string | null)[] = Object.keys(family.drivers);
  if (keys.length === 0 || mapping.has(null)) keys.push(null);
  const indexKeywords = registryIndex().keywords;
  const hasDrivers = Object.keys(family.drivers).length > 0;
  return keys.map((driver) => {
    const replaces = mapping.get(driver) ?? [];
    const driverRecipes = family.recipes.filter((recipe) =>
      driver === null
        ? !hasDrivers || (!recipe.compose.includes("driver=") && recipe.compose.includes(family.primitive))
        : recipe.compose.includes(`driver=${driver}`),
    );
    const recipe = bestRecipe(q, driverRecipes);
    const use = driver === null ? undefined : family.drivers[driver];
    const label = driver === null ? family.primitive : `${family.primitive} driver=${driver}`;
    const kw = [...(indexKeywords[label] ?? []), ...(driver === null ? (indexKeywords[family.primitive] ?? []) : [])];
    const baseScore =
      keywordsScore(q, kw) +
      textScore(q, [family.family, family.primitive, driver ?? ""].join(" "), 10) +
      Math.max(0, ...replaces.map((name) => textScore(q, name, 12))) +
      textScore(q, use?.slot, 6) +
      textScore(q, use?.use, 2) +
      textScore(q, primitive?.visual, 1) +
      textScore(q, primitive?.job, 2) +
      recipe.score;
    return {
      label,
      primitive,
      replaces,
      driver,
      recipe: recipe.compose,
      score: baseScore > 0 ? baseScore + 3 : 0,
    };
  });
}

let cachedSearchablePieces: Piece[] | undefined;

function searchablePieces(): readonly Piece[] {
  if (cachedSearchablePieces !== undefined) return cachedSearchablePieces;
  const index = registryIndex();
  const families = registryFamilies();
  const avoided = new Set(index.choices.flatMap((choice) => choice.avoid));
  const replaced = new Set(families.flatMap((family) => family.replaces.map((name) => name.toLowerCase())));
  const familyPrimitives = new Set(families.map((family) => family.primitive.toLowerCase()));
  cachedSearchablePieces = index.pieces.filter((piece) => {
    if (piece.role === "internal" || piece.role === "deprecated") return false;
    if (forbiddenStock.has(piece.name) || avoided.has(piece.name)) return false;
    if (replaced.has(piece.name.toLowerCase())) return false;
    if (familyPrimitives.has(piece.name.toLowerCase())) return false;
    if (piece.svelte?.import === null && piece.astro?.import === null) return false;
    return true;
  });
  return cachedSearchablePieces;
}

function pieceEntries(q: CompiledQuery): Entry[] {
  const indexKeywords = registryIndex().keywords;
  return searchablePieces().map((piece) => {
    const kw = indexKeywords[piece.name];
    const baseScore =
      keywordsScore(q, kw) +
      textScore(q, piece.name, 10) +
      textScore(q, piece.visual, 1) +
      textScore(q, piece.job, 2) +
      textScore(q, piece.composes.join(" "), 1);
    return {
      label: piece.name,
      primitive: piece,
      replaces: [],
      driver: null,
      recipe: null,
      score: baseScore > 0 ? baseScore + roleBonus(piece) : 0,
    };
  });
}

function supportsFramework(entry: Entry, framework: Framework): boolean {
  const { primitive } = entry;
  if (primitive === null) return false;
  const hasAstro = Boolean(primitive.astro?.import);
  const hasSvelte = Boolean(primitive.svelte?.import);
  if (framework === "astro") return hasAstro;
  if (framework === "svelte") return hasSvelte;
  return hasAstro || hasSvelte;
}

function frameworkImport(primitive: Piece | null, framework: Framework, side: "svelte" | "astro"): string | null {
  if (side === "svelte") return framework === "astro" ? null : (primitive?.svelte?.import ?? null);
  return framework === "svelte" ? null : (primitive?.astro?.import ?? null);
}

function toMatch(entry: Entry, framework: Framework, withProps = false): Match {
  const { primitive } = entry;
  const props = withProps && primitive ? registryPieceDetails()[primitive.name]?.props : undefined;
  return {
    title: entry.label,
    name: primitive?.name ?? entry.label,
    replaces: entry.replaces,
    driver: entry.driver,
    recipe: entry.recipe,
    svelte: frameworkImport(primitive, framework, "svelte"),
    astro: frameworkImport(primitive, framework, "astro"),
    docs: primitive?.docs ? docsUrl(primitive.docs) : null,
    ...(props ? { props } : {}),
    score: entry.score,
  };
}

export function findMatches(
  need: string,
  limit: number | undefined = undefined,
  framework: Framework = "all",
  withProps = false,
): Match[] {
  const avoided = avoidedPiece(need);
  const warning = avoided === undefined ? null : avoidNote(avoided);
  const choice = avoided === undefined ? choiceFor(need) : choiceAvoiding(avoided);
  const chosen = choice === undefined ? [] : choiceMatches(choice, framework, withProps);
  if (chosen.length > 0)
    return chosen
      .slice(0, limit)
      .map((match) => (warning === null ? match : { ...match, warning: `${avoided}: ${warning}` }));
  const query = queryWords(need);
  if (query.length === 0) return [];
  const compiled = compileQuery(need, query);
  const ranked = [...registryFamilies().flatMap((family) => familyEntries(compiled, family)), ...pieceEntries(compiled)]
    .filter((entry) => entry.score >= minimumScore && supportsFramework(entry, framework))
    .sort((a, b) => b.score - a.score || a.label.localeCompare(b.label));
  const top = ranked[0]?.score ?? 0;
  const floor = top >= 12 ? Math.max(4, Math.floor(top * 0.35)) : minimumScore;
  return ranked
    .filter((entry) => entry.score >= floor)
    .slice(0, limit ?? defaultLimit)
    .map((entry) => toMatch(entry, framework, withProps));
}

function compactImport(statement: string): string {
  const named = /^import\s+(\{[^}]+\})\s+from\s+"([^"]+)"/.exec(statement);
  if (named) return `${named[1]} ${named[2]}`;
  const def = /^import\s+\w+\s+from\s+"([^"]+)"/.exec(statement);
  if (def?.[1]) return def[1];
  return statement;
}

type GroupedMatch = Match & { drivers: string[] };

function mergeDriverMatch(existing: GroupedMatch, match: Match): void {
  if (match.driver !== null && !existing.drivers.includes(match.driver)) existing.drivers.push(match.driver);
  for (const name of match.replaces) {
    if (!existing.replaces.includes(name)) existing.replaces.push(name);
  }
  if (existing.recipe === null && match.recipe !== null) existing.recipe = match.recipe;
}

function groupSiblingDrivers(matches: readonly Match[]): GroupedMatch[] {
  const byName = new Map<string, GroupedMatch>();
  const out: GroupedMatch[] = [];
  for (const match of matches) {
    if (match.driver === null) {
      out.push({ ...match, drivers: [] });
      continue;
    }
    const existing = byName.get(match.name);
    if (existing) {
      mergeDriverMatch(existing, match);
      continue;
    }
    const grouped: GroupedMatch = { ...match, replaces: [...match.replaces], drivers: [match.driver] };
    byName.set(match.name, grouped);
    out.push(grouped);
  }
  return out;
}

const useNote = (match: Match): string => (match.use === undefined ? "" : `  USE for ${match.use}`);

function withRule(matches: readonly Match[], text: string): string {
  const { rule, warning } = matches[0] ?? {};
  if (warning !== undefined) return `${warning}\n${text}`;
  return rule === undefined ? text : `${text}\nRule: ${rule}`;
}

function format(match: Match, rank: number): string[] {
  const annotation = match.replaces.length > 0 ? ` (replaces ${match.replaces.join(", ")})` : "";
  const lines = [`${rank}. ${match.title}${annotation}${useNote(match)}`];
  if (match.recipe !== null) lines.push(`   recipe: ${match.recipe}`);
  if (match.svelte !== null) lines.push(`   svelte: ${match.svelte}`);
  if (match.astro !== null) lines.push(`   astro:  ${match.astro}`);
  if (match.props?.length) lines.push(`   props:  ${match.props.join(", ")}`);
  if (match.docs !== null) lines.push(`   docs:   ${match.docs}`);
  return lines;
}

function formatCompact(match: GroupedMatch, rank: number): string {
  const title = match.drivers.length > 1 ? `${match.name} [${match.drivers.join(", ")}]` : match.title;
  const replaces = match.replaces.length > 0 ? ` (replaces ${match.replaces.join(", ")})` : "";
  const parts = [`${rank}. ${title}${replaces}${useNote(match)}`];
  if (match.recipe !== null) parts.push(`recipe: ${match.recipe}`);
  if (match.svelte !== null) parts.push(`svelte: ${compactImport(match.svelte)}`);
  if (match.astro !== null) parts.push(`astro: ${compactImport(match.astro)}`);
  if (match.props?.length) parts.push(`props: ${match.props.join(", ")}`);
  if (match.docs !== null) parts.push(match.docs.replace(/^https:\/\/brand\.hmziq\.rs/, ""));
  return parts.join(" | ");
}

function formatListRow(match: GroupedMatch): string {
  const title = match.drivers.length > 1 ? `${match.name} [${match.drivers.join(", ")}]` : match.title;
  const path = match.docs?.replace(/^https:\/\/brand\.hmziq\.rs/, "") ?? "";
  const target = match.svelte ?? match.astro ?? "";
  const props = match.props?.length ? `props: ${match.props.join(", ")}` : "";
  return [`${title}${useNote(match)}`, target ? compactImport(target) : "", path, props].filter(Boolean).join("  ");
}

export const find: Command = {
  name: "find",
  summary: "find the primitive and driver for a UI need",
  usage: findUsage,
  run(argv, cwd) {
    return Promise.resolve(execute(argv, cwd));
  },
};

function parse(argv: string[]) {
  return parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      help: { type: "boolean", short: "h", default: false },
      framework: { type: "string" },
      json: { type: "boolean", default: false },
      compact: { type: "boolean", default: false },
      list: { type: "boolean", default: false },
      limit: { type: "string" },
      need: { type: "string", multiple: true },
      "with-props": { type: "boolean", default: false },
    },
  });
}

function parseLimit(raw: string | undefined, isList: boolean): number | undefined {
  if (raw === undefined) return isList ? listLimit : undefined;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) throw new Error(`Invalid --limit "${raw}".`);
  return parsed;
}

function renderSingleNeed(
  need: string,
  matches: readonly Match[],
  values: { compact: boolean; list: boolean },
): string {
  if (matches.length === 0) {
    const hints = closestNames(need);
    const suffix =
      hints.length > 0 ? ` Closest: ${hints.join(", ")}.` : " Run hmziq-brand families to see the families.";
    return `No match for "${need}".${suffix}`;
  }
  if (values.list) return withRule(matches, groupSiblingDrivers(matches).map(formatListRow).join("\n"));
  if (values.compact) {
    const lines = groupSiblingDrivers(matches).map((match, index) => formatCompact(match, index + 1));
    return withRule(matches, lines.join("\n"));
  }
  return withRule(matches, matches.flatMap((match, index) => format(match, index + 1)).join("\n"));
}

function resolveNeeds(batch: readonly string[] | undefined, positionals: readonly string[]): string[] {
  const fromFlags = (batch ?? []).map((item) => item.trim()).filter((item) => item !== "");
  if (fromFlags.length > 0) return fromFlags;
  const joined = positionals.join(" ").trim();
  return joined === "" ? [] : [joined];
}

function execute(argv: string[], cwd: string): number {
  let parsed: ReturnType<typeof parse>;
  try {
    parsed = parse(argv);
  } catch (error) {
    return usageError(error, findUsage);
  }
  const { values, positionals } = parsed;
  if (values.help) {
    console.log(findUsage);
    return 0;
  }
  let framework: Framework;
  let limit: number | undefined;
  try {
    framework = parseFramework(values.framework, cwd);
    limit = parseLimit(values.limit, values.list);
  } catch (error) {
    return usageError(error, findUsage);
  }
  const needs = resolveNeeds(values.need, positionals);
  if (needs.length === 0) {
    console.error(`find needs a need, for example: hmziq-brand find "toc"\n\n${findUsage}`);
    return 2;
  }
  const results = needs.map((need) => ({ need, matches: findMatches(need, limit, framework, values["with-props"]) }));
  const anyMiss = results.some((item) => item.matches.length === 0);
  if (values.json) {
    console.log(JSON.stringify(needs.length === 1 && results[0] ? results[0].matches : results));
    return anyMiss ? 1 : 0;
  }
  const text =
    needs.length === 1 && results[0]
      ? renderSingleNeed(results[0].need, results[0].matches, values)
      : results.map((item) => `[${item.need}]\n${renderSingleNeed(item.need, item.matches, values)}`).join("\n\n");
  console.log(text);
  return anyMiss ? 1 : 0;
}
