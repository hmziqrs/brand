import { describe, expect, test } from "bun:test";
import {
  choiceProblems,
  familyProblems,
  loadChoices,
  loadRoster,
  loadStarterFiles,
  starterProblems,
  type Choice,
  type Family,
  type Piece,
} from "../../../scripts/check-families.ts";

const card: Piece = { name: "Card", role: "primitive", family: "card" };
const tabs: Piece = { name: "Tabs", role: "recipe", family: "rail" };
const rail: Piece = { name: "Rail", role: "primitive", family: "rail" };
const railFamily: Family = {
  family: "rail",
  primitive: "Rail",
  drivers: { scrollspy: {}, mode: {} },
  recipes: [],
  replaces: [],
};
const cardFamily: Family = { family: "card", primitive: "Card", recipes: [] };
const base = (over: { families?: Family[]; pieces?: Piece[]; exported?: string[] } = {}) => ({
  families: over.families ?? [railFamily, cardFamily],
  pieces: over.pieces ?? [card, tabs, rail],
  exported: new Set(over.exported ?? []),
});

describe("familyProblems", () => {
  test("passes a consistent roster", () => {
    expect(familyProblems(base())).toEqual([]);
  });

  test("reports a family whose primitive is not a primitive piece of that family", () => {
    const problems = familyProblems(base({ families: [{ family: "ghost", primitive: "Nope", recipes: [] }] }));
    expect(problems).toEqual([
      'ghost: primitive Nope is not a pieces.json piece with role "primitive" and family "ghost"',
    ]);
  });

  test("reports a replaced name that is still exported without role deprecated", () => {
    const old: Piece = { name: "Toc", role: "recipe", family: "rail" };
    const replaced = { ...railFamily, replaces: ["Toc"] };
    const pieces = [card, tabs, rail, old];
    expect(familyProblems(base({ families: [replaced, cardFamily], pieces, exported: ["Toc"] }))).toEqual([
      'rail: Toc is replaced by this family but still exported from a barrel; set role "deprecated" with replacedBy in pieces.json',
    ]);
    const deprecated = { ...old, role: "deprecated" };
    expect(
      familyProblems(
        base({ families: [replaced, cardFamily], pieces: [card, tabs, rail, deprecated], exported: ["Toc"] }),
      ),
    ).toEqual([]);
  });

  test("reports a non-internal piece with neither family nor job", () => {
    const loose: Piece = { name: "Loose", role: "recipe" };
    expect(familyProblems(base({ pieces: [card, tabs, rail, loose] }))).toEqual([
      "Loose: not internal, so it needs a family or a job in pieces.json",
    ]);
    expect(familyProblems(base({ pieces: [card, tabs, rail, { ...loose, role: "internal" }] }))).toEqual([]);
  });

  test("reports two primitives that share a family", () => {
    const second: Piece = { name: "Strip", role: "primitive", family: "rail" };
    expect(familyProblems(base({ pieces: [card, tabs, rail, second] }))).toEqual([
      'rail: 2 pieces share it with role "primitive" (Rail, Strip); one family has one primitive',
    ]);
  });

  test("reports a recipe that names an unknown piece", () => {
    const family = { ...railFamily, recipes: [{ compose: "Ghost driver=scrollspy" }] };
    expect(familyProblems(base({ families: [family, cardFamily] }))).toEqual([
      'rail: recipe "Ghost driver=scrollspy" names unknown piece Ghost',
      'rail: recipe "Ghost driver=scrollspy" names unknown piece Ghost before driver=scrollspy',
    ]);
  });

  test("reports a driver the owning family does not define", () => {
    const family = { ...railFamily, recipes: [{ compose: "Rail driver=nope" }] };
    expect(familyProblems(base({ families: [family, cardFamily] }))).toEqual([
      'rail: recipe "Rail driver=nope" uses driver=nope on Rail, which family rail does not define',
    ]);
  });

  test("reports a driver on a piece that has no family", () => {
    const orphan: Piece = { name: "Orphan", role: "internal" };
    const family = { ...railFamily, recipes: [{ compose: "Orphan driver=scrollspy" }] };
    expect(familyProblems(base({ families: [family, cardFamily], pieces: [card, tabs, rail, orphan] }))).toEqual([
      'rail: recipe "Orphan driver=scrollspy" uses driver=scrollspy on Orphan, which has no family',
    ]);
  });

  test("attributes a driver to the nearest PascalCase name before it", () => {
    const family = { ...railFamily, recipes: [{ compose: "Tabs and Rail driver=scrollspy" }] };
    expect(familyProblems(base({ families: [family, cardFamily] }))).toEqual([]);
    const misses = { ...railFamily, recipes: [{ compose: "Tabs and Rail driver=mode" }] };
    expect(familyProblems(base({ families: [misses, cardFamily] }))).toEqual([]);
    const tabsDriver = { ...railFamily, recipes: [{ compose: "Tabs driver=missing and Rail" }] };
    expect(familyProblems(base({ families: [tabsDriver, cardFamily] }))).toEqual([
      'rail: recipe "Tabs driver=missing and Rail" uses driver=missing on Tabs, which family rail does not define',
    ]);
  });
});

describe("choiceProblems", () => {
  test("rejects a docs page that does not exist", () => {
    const choice: Choice = { job: "social-image", needs: ["og"], use: [{ page: "ghost" }], avoid: [] };
    expect(choiceProblems([choice], [])).toEqual(["choices: social-image names unknown docs page ghost"]);
  });

  const choice: Choice = { job: "toc", needs: ["toc"], use: [{ piece: "Rail" }], avoid: ["Tabs"] };

  test("accepts choices that name known pieces and share no need", () => {
    expect(choiceProblems([choice], [card, tabs, rail])).toEqual([]);
  });

  test("reports an unknown piece, a shared need and a piece both used and avoided", () => {
    const other: Choice = { job: "cards", needs: ["toc"], use: [{ piece: "Ghost" }], avoid: ["Rail"] };
    expect(choiceProblems([choice, other], [card, tabs, rail])).toEqual([
      "choices: cards names unknown piece Ghost",
      "choices: cards avoids Rail, which another choice uses",
      'choices: "toc" belongs to both toc and cards',
    ]);
  });
});

describe("starterProblems", () => {
  const choice: Choice = { job: "hero", needs: ["hero"], use: [{ piece: "HeroShell" }], avoid: ["ProductHero"] };
  const pieces: Piece[] = [{ name: "ProductHero", svelteFile: "blocks/sections/product-hero.svelte" }];
  const problems = (source: string) => starterProblems(new Map([["page", source]]), [choice], pieces);

  test.each([
    'import ProductHero from "#brand/blocks/sections/product-hero.astro";',
    "import Top from '$brand/blocks/sections/product-hero.svelte';",
    'import { ProductHero } from "$brand/blocks/sections/index.js";',
    'const hero = await import("$brand/blocks/sections/product-hero.svelte");',
  ])("reports %s", (source) => {
    expect(problems(source)).toEqual([
      "page uses ProductHero, which packages/brand-roster/families.json says not to use",
    ]);
  });

  test.each([
    'import HeroShell from "#brand/blocks/site/hero-shell.astro";',
    'import type { Visual } from "$brand/blocks/sections/product-hero.svelte";',
  ])("accepts %s", (source) => {
    expect(problems(source)).toEqual([]);
  });

  test("both starters use only the pieces the roster allows", () => {
    const files = loadStarterFiles();
    expect(files.has("boilerplates/astro-app/src/pages/index.astro")).toBe(true);
    expect(files.has("boilerplates/svelte-app/src/routes/(site)/+page.svelte")).toBe(true);
    expect(starterProblems(files, loadChoices(), loadRoster().pieces)).toEqual([]);
  });
});
