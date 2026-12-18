import { parseArgs } from "node:util";
import { usageError, type Command } from "./command.ts";
import { docsUrl, pieceNamed, primitiveOf, registry, type Family, type Piece, type Recipe } from "./registry.ts";

export const findUsage = `Usage: hmziq-brand find <need> [options]

Finds the primitive and driver for a UI need in the bundled registry. Matches
component and family names, replaced names, recipe and driver text, visuals
and jobs. Prints the top 3 matches, each with its recipe, imports and docs URL.

Options:
  --json       print the matches as a JSON array
  -h, --help   show this

Exit 1 when nothing matches.`;

const stopWords = new Set(["a", "an", "and", "for", "i", "in", "my", "need", "of", "the", "to", "want", "with"]);
const minimumScore = 2;
const resultLimit = 3;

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
  replaces: string[];
  driver: string | null;
  recipe: string | null;
  svelte: string | null;
  astro: string | null;
  docs: string | null;
  score: number;
};

function words(text: string): string[] {
  return text
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word !== "");
}

function queryWords(need: string): string[] {
  const all = words(need);
  return all.filter((word) => !stopWords.has(word));
}

function tokenScore(query: string, fieldWords: readonly string[], weight: number): number {
  let best = 0;
  for (const word of fieldWords) {
    if (word === query) return weight;
    if (query.length >= 3 && word.startsWith(query)) best = weight / 2;
  }
  return best;
}

function textScore(query: readonly string[], text: string | null | undefined, weight: number): number {
  if (text === null || text === undefined || text === "") return 0;
  const fieldWords = words(text);
  let score = 0;
  for (const word of query) score += tokenScore(word, fieldWords, weight);
  if (query.length > 1 && ` ${fieldWords.join(" ")} `.includes(` ${query.join(" ")} `)) score += weight * 2;
  return score;
}

function driverFor(family: Family, piece: Piece): string | null {
  const named = piece.replacedBy?.match(/driver=([\w-]+)/)?.[1];
  if (named !== undefined && Object.hasOwn(family.drivers, named)) return named;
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

function bestRecipe(query: readonly string[], recipes: readonly Recipe[]): { compose: string | null; score: number } {
  let best = { compose: recipes[0]?.compose ?? null, score: 0 };
  for (const recipe of recipes) {
    const score = textScore(query, recipe.need, 5) + textScore(query, recipe.compose, 3);
    if (score > best.score) best = { compose: recipe.compose, score };
  }
  return best;
}

function familyEntries(query: readonly string[], family: Family): Entry[] {
  const primitive = primitiveOf(family) ?? null;
  const mapping = new Map<string | null, string[]>();
  for (const name of family.replaces) {
    const driver = driverForReplaced(family, name);
    mapping.set(driver, [...(mapping.get(driver) ?? []), name]);
  }
  const keys: (string | null)[] = Object.keys(family.drivers);
  if (keys.length === 0 || mapping.has(null)) keys.push(null);
  return keys.map((driver) => {
    const replaces = mapping.get(driver) ?? [];
    const hasDrivers = Object.keys(family.drivers).length > 0;
    const driverRecipes = family.recipes.filter((recipe) =>
      driver === null
        ? !hasDrivers || (!recipe.compose.includes("driver=") && recipe.compose.includes(family.primitive))
        : recipe.compose.includes(`driver=${driver}`),
    );
    const recipe = bestRecipe(query, driverRecipes);
    const use = driver === null ? undefined : family.drivers[driver];
    const score =
      textScore(query, [family.family, family.primitive, driver ?? ""].join(" "), 10) +
      Math.max(0, ...replaces.map((name) => textScore(query, name, 12))) +
      textScore(query, use?.slot, 6) +
      textScore(query, use?.use, 2) +
      textScore(query, primitive?.visual, 1) +
      textScore(query, primitive?.job, 2) +
      recipe.score;
    return {
      label: driver === null ? family.primitive : `${family.primitive} driver=${driver}`,
      primitive,
      replaces,
      driver,
      recipe: recipe.compose,
      score,
    };
  });
}

function pieceEntries(query: readonly string[]): Entry[] {
  const replaced = new Set(registry.families.flatMap((family) => family.replaces.map((name) => name.toLowerCase())));
  return registry.pieces
    .filter((piece) => !piece.family && piece.role !== "internal" && !replaced.has(piece.name.toLowerCase()))
    .map((piece) => ({
      label: piece.name,
      primitive: piece,
      replaces: [],
      driver: null,
      recipe: null,
      score:
        textScore(query, piece.name, 10) +
        textScore(query, piece.visual, 1) +
        textScore(query, piece.job, 2) +
        textScore(query, piece.composes.join(" "), 1) +
        textScore(query, piece.replacedBy, 3),
    }));
}

function toMatch(entry: Entry): Match {
  const primitive = entry.primitive;
  return {
    title: entry.label,
    replaces: entry.replaces,
    driver: entry.driver,
    recipe: entry.recipe,
    svelte: primitive?.svelte?.import ?? null,
    astro: primitive?.astro?.import ?? null,
    docs: primitive?.docs ? docsUrl(primitive.docs) : null,
    score: entry.score,
  };
}

export function findMatches(need: string): Match[] {
  const query = queryWords(need);
  if (query.length === 0) return [];
  return [...registry.families.flatMap((family) => familyEntries(query, family)), ...pieceEntries(query)]
    .filter((entry) => entry.score >= minimumScore)
    .sort((a, b) => b.score - a.score || a.label.localeCompare(b.label))
    .slice(0, resultLimit)
    .map(toMatch);
}

function format(match: Match, rank: number): string[] {
  const annotation = match.replaces.length > 0 ? ` (replaces ${match.replaces.join(", ")})` : "";
  const lines = [`${rank}. ${match.title}${annotation}`];
  if (match.recipe !== null) lines.push(`   recipe: ${match.recipe}`);
  if (match.svelte !== null) lines.push(`   svelte: ${match.svelte}`);
  if (match.astro !== null) lines.push(`   astro:  ${match.astro}`);
  if (match.docs !== null) lines.push(`   docs:   ${match.docs}`);
  return lines;
}

export const find: Command = {
  name: "find",
  summary: "find the primitive and driver for a UI need",
  usage: findUsage,
  run(argv) {
    return new Promise<number>((resolve) => resolve(execute(argv)));
  },
};

function parse(argv: string[]) {
  return parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      help: { type: "boolean", short: "h", default: false },
      json: { type: "boolean", default: false },
    },
  });
}

function execute(argv: string[]): number {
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
  const need = positionals.join(" ").trim();
  if (need === "") {
    console.error(`find needs a need, for example: hmziq-brand find "toc"\n\n${findUsage}`);
    return 2;
  }
  const matches = findMatches(need);
  if (values.json) {
    console.log(JSON.stringify(matches, null, 2));
    return matches.length > 0 ? 0 : 1;
  }
  if (matches.length === 0) {
    console.log(`No match for "${need}". Run hmziq-brand families to see the families.`);
    return 1;
  }
  console.log(matches.flatMap((match, index) => format(match, index + 1)).join("\n"));
  return 0;
}
