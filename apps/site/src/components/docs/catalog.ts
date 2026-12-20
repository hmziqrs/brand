import { DOCS_GROUPS, docsPages, type DocsPage, type PropsTable } from "@hmziqrs/brand-roster/docs";
import registry from "@hmziqrs/brand-roster/registry.json";
import type { CodeFile } from "@hmziqrs/brand-core/code-tokenize";
import type { DocsMenuGroup } from "@hmziqrs/brand-core/docs-reference";
import type { DocsSearchItem } from "@hmziqrs/brand-core/props";
import propsJson from "../../data/props.json";
import cliPiecesJson from "../../../../../packages/brand-roster/cli-registry-pieces.json";

type CliSlots = string[] | { svelte?: string[]; astro?: string[] };

interface CliPieceEntry {
  props?: string[];
  slots?: CliSlots;
  example?: { svelte?: string; astro?: string };
  note?: string;
  parts?: string[] | { svelte?: string[]; astro?: string[] };
  comp?: number;
  propsType?: string;
}

export interface SlotRow {
  piece: string;
  name: string;
  frameworks: string;
}

const cliPieces: Record<string, CliPieceEntry> = cliPiecesJson;
const CLI_PROP_PATTERN = /^([a-zA-Z0-9_$-]+)(\?)?:\s*([\s\S]+)$/;

const demoKeys = new Set(Object.keys(import.meta.glob("../../demos/*/*.{astro,svelte}")));
const guideKeys = new Set(Object.keys(import.meta.glob("../../pages/docs/*.astro")));

const props: PropsTable = propsJson;

export const previewCopy = {
  tabs: "Example views",
  preview: "Preview",
  svelte: "Svelte",
  astro: "Astro",
  svelteOnly: "Svelte only",
  kit: "Kit",
  direction: "Direction",
  theme: "Theme",
  ltr: "LTR",
  rtl: "RTL",
  light: "Light",
  dark: "Dark",
  width: "Width",
  full: "Full",
  narrow: "Narrow",
} as const;

export const componentCopy = {
  recipes: "Recipes",
  need: "Need",
  compose: "Compose",
  replaces: "Replaces",
  props: "Props",
  prop: "Prop",
  type: "Type",
  defaultValue: "Default",
  optional: "Optional",
  required: "Required",
  requirement: "Requirement",
  copyLink: "Copy link",
  copiedLink: "Copied",
  importLabel: "Import",
  slots: "Slots",
  slot: "Slot",
  piece: "Component",
  framework: "Framework",
  both: "Svelte, Astro",
  allRecipes: "Browse recipes",
  invariants: "Invariants",
  noRecipes: "No composition recipe is recorded for this piece.",
  noProps: "No props type is recorded for this piece.",
  noInvariants: "No data-slot or event contract is recorded for this piece.",
  doNot: "Do not",
} as const;

export const guideCopy = {
  framework: "Framework",
} as const;

export const shellCopy = {
  menu: "Browse docs",
  contents: "On this page",
} as const;

export function demoExists(slug: string, name: string): boolean {
  return demoKeys.has(`../../demos/${slug}/${name}.astro`) || demoKeys.has(`../../demos/${slug}/${name}.svelte`);
}

export function pageExists(kind: DocsPage["kind"], slug: string): boolean {
  return kind === "guide"
    ? guideKeys.has(`../../pages/docs/${slug}.astro`)
    : demoKeys.has(`../../demos/${slug}/index.astro`) || demoKeys.has(`../../demos/${slug}/index.svelte`);
}

export function componentPages(): DocsPage[] {
  return docsPages().filter((page) => page.kind === "component" && pageExists(page.kind, page.slug));
}

export function builtComponentSlugs(): Set<string> {
  return new Set(componentPages().map((page) => page.slug));
}

export function isBuiltDocsPage(page: { slug: string; href: string }): boolean {
  return !page.href.startsWith("/docs/components/") || builtComponentSlugs().has(page.slug);
}

export function foundationPages(): DocsPage[] {
  return docsPages().filter((page) => page.kind === "foundation" && pageExists(page.kind, page.slug));
}

export function sidebarMenu(): DocsMenuGroup[] {
  return DOCS_GROUPS.flatMap((group) => {
    const pages = group.pages
      .filter((page) => pageExists(page.kind, page.slug))
      .map((page) => ({ title: page.title, slug: page.slug }));
    return pages.length > 0 ? [{ group: group.title, pages }] : [];
  });
}

function orderedDocsPages(): { group: string; page: (typeof DOCS_GROUPS)[number]["pages"][number] }[] {
  return DOCS_GROUPS.flatMap((group) =>
    group.pages.filter((page) => pageExists(page.kind, page.slug)).map((page) => ({ group: group.title, page })),
  );
}

function docsSearchLede(full: DocsPage | undefined): string | undefined {
  if (!full) return undefined;
  if (full.visual !== "") return full.visual;
  const pieceNames = full.pieces.map((piece) => piece.name).join(", ");
  if (pieceNames !== "") return pieceNames;
  const sectionTitles = full.sections.map((section) => section.title).join(", ");
  return sectionTitles !== "" ? sectionTitles : undefined;
}

export function docsSearchItems(): DocsSearchItem[] {
  const bySlug = new Map(docsPages().map((page) => [page.slug, page]));
  return orderedDocsPages().map(({ group, page }) => ({
    title: page.title,
    href: page.href,
    slug: page.slug,
    locale: "en",
    group,
    lede: docsSearchLede(bySlug.get(page.slug)),
  }));
}

export function docsNeighbors(slug: string): {
  prev?: { title: string; href: string };
  next?: { title: string; href: string };
} {
  const ordered = orderedDocsPages();
  const index = ordered.findIndex((entry) => entry.page.slug === slug);
  if (index === -1) return {};
  const before = ordered[index - 1]?.page;
  const after = ordered[index + 1]?.page;
  return {
    prev: before ? { title: before.title, href: before.href } : undefined,
    next: after ? { title: after.title, href: after.href } : undefined,
  };
}

export function hrefForSlug(slug: string): string {
  return docsPages().find((page) => page.slug === slug)?.href ?? "/docs/";
}

const IMPORT_ENTRY_PATTERN = /^(svelte|astro)\s+`([^`]+)`$/i;

export function importFiles(page: DocsPage): CodeFile[] {
  const line = registry.pages.find((entry) => entry.href === page.href)?.importLine;
  if (!line || !line.startsWith("Import:")) return [];
  return line
    .slice("Import:".length)
    .split("·")
    .flatMap((part) => {
      const match = IMPORT_ENTRY_PATTERN.exec(part.trim());
      if (!match) return [];
      const [, framework, code] = match;
      if (!framework || !code) return [];
      const label = framework.toLowerCase() === "svelte" ? previewCopy.svelte : previewCopy.astro;
      return [{ label, code, lang: "typescript" as const }];
    });
}

function parseCliProp(raw: string): PropsTable[string][number] | undefined {
  const match = CLI_PROP_PATTERN.exec(raw.trim());
  if (!match) return undefined;
  const [, name, optional, rest] = match;
  if (!name || !rest) return undefined;
  const eqIndex = rest.lastIndexOf(" = ");
  const hasDefault = eqIndex !== -1;
  const type = (hasDefault ? rest.slice(0, eqIndex) : rest).trim();
  const defaultValue = hasDefault ? rest.slice(eqIndex + 3).trim() : undefined;
  if (type === "") return undefined;
  return { name, type, optional: optional === "?", ...(defaultValue ? { default: defaultValue } : {}) };
}

function defaultsByProp(page: DocsPage): Map<string, string> {
  const defaults = new Map<string, string>();
  for (const piece of page.pieces) {
    const entry = cliPieces[piece.name];
    for (const raw of entry?.props ?? []) {
      const parsed = parseCliProp(raw);
      if (parsed?.default && !defaults.has(parsed.name)) {
        defaults.set(parsed.name, parsed.default);
      }
    }
  }
  return defaults;
}

function fallbackPropTables(page: DocsPage): { type: string; rows: PropsTable[string] }[] {
  const seen = new Set<string>();
  const tables: { type: string; rows: PropsTable[string] }[] = [];
  for (const piece of page.pieces) {
    if (seen.has(piece.name)) continue;
    seen.add(piece.name);
    const entry = cliPieces[piece.name];
    if (!entry?.props || entry.props.length === 0) continue;
    const rows: PropsTable[string] = [];
    const seenProps = new Set<string>();
    for (const raw of entry.props) {
      const parsed = parseCliProp(raw);
      if (!parsed || seenProps.has(parsed.name)) continue;
      seenProps.add(parsed.name);
      rows.push(parsed);
    }
    if (rows.length > 0) tables.push({ type: piece.name, rows });
  }
  return tables;
}

export function propTables(page: DocsPage): { type: string; rows: PropsTable[string] }[] {
  const defaults = defaultsByProp(page);
  const primary = page.props.flatMap((type) => {
    const rows = props[type];
    if (!rows || rows.length === 0) return [];
    const enriched = rows.map((row) => {
      const fallbackDefault = row.default ?? defaults.get(row.name);
      return fallbackDefault ? { ...row, default: fallbackDefault } : row;
    });
    return [{ type, rows: enriched }];
  });
  return primary.length > 0 ? primary : fallbackPropTables(page);
}

function addFrameworkSlots(byName: Map<string, Set<string>>, names: string[] | undefined, label: string): void {
  for (const name of names ?? []) {
    const set = byName.get(name) ?? new Set<string>();
    set.add(label);
    byName.set(name, set);
  }
}

function entrySlots(entry: CliPieceEntry): { name: string; frameworks: string }[] {
  const { slots } = entry;
  if (!slots) return [];
  if (Array.isArray(slots)) {
    return slots.map((name) => ({ name, frameworks: componentCopy.both }));
  }
  const byName = new Map<string, Set<string>>();
  addFrameworkSlots(byName, slots.svelte, previewCopy.svelte);
  addFrameworkSlots(byName, slots.astro, previewCopy.astro);
  return [...byName.entries()].map(([name, frameworks]) => ({
    name,
    frameworks: [...frameworks].join(", "),
  }));
}

export function componentSlots(page: DocsPage): SlotRow[] {
  const seen = new Set<string>();
  const rows: SlotRow[] = [];
  for (const piece of page.pieces) {
    const entry = cliPieces[piece.name];
    if (!entry?.slots) continue;
    for (const slot of entrySlots(entry)) {
      const key = `${piece.name}:${slot.name}`;
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push({ piece: piece.name, name: slot.name, frameworks: slot.frameworks });
    }
  }
  return rows;
}
