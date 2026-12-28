import { DOCS_GROUPS, docsPages, type DocsPage, type PropsTable } from "@hmziqrs/brand-roster/docs";
import registry from "@hmziqrs/brand-roster/registry.json";
import type { CodeFile } from "@hmziqrs/brand-core/code-tokenize";
import type { DocsMenuGroup } from "@hmziqrs/brand-core/docs-reference";
import { localizedHrefFor } from "@hmziqrs/brand-core/i18n/routing";
import type { DocsSearchItem } from "@hmziqrs/brand-core/props";
import { baseLocale, locales } from "$paraglide/runtime.js";
import { docs_component_all_recipes } from "$paraglide/messages/docs_component_all_recipes.js";
import { docs_component_compose } from "$paraglide/messages/docs_component_compose.js";
import { docs_component_copied } from "$paraglide/messages/docs_component_copied.js";
import { docs_component_copy_link } from "$paraglide/messages/docs_component_copy_link.js";
import { docs_component_default } from "$paraglide/messages/docs_component_default.js";
import { docs_component_do_not } from "$paraglide/messages/docs_component_do_not.js";
import { docs_component_framework } from "$paraglide/messages/docs_component_framework.js";
import { docs_component_import } from "$paraglide/messages/docs_component_import.js";
import { docs_component_invariants } from "$paraglide/messages/docs_component_invariants.js";
import { docs_component_need } from "$paraglide/messages/docs_component_need.js";
import { docs_component_no_invariants } from "$paraglide/messages/docs_component_no_invariants.js";
import { docs_component_no_props } from "$paraglide/messages/docs_component_no_props.js";
import { docs_component_no_recipes } from "$paraglide/messages/docs_component_no_recipes.js";
import { docs_component_optional } from "$paraglide/messages/docs_component_optional.js";
import { docs_component_piece } from "$paraglide/messages/docs_component_piece.js";
import { docs_component_prop } from "$paraglide/messages/docs_component_prop.js";
import { docs_component_props } from "$paraglide/messages/docs_component_props.js";
import { docs_component_recipes } from "$paraglide/messages/docs_component_recipes.js";
import { docs_component_replaces } from "$paraglide/messages/docs_component_replaces.js";
import { docs_component_required } from "$paraglide/messages/docs_component_required.js";
import { docs_component_requirement } from "$paraglide/messages/docs_component_requirement.js";
import { docs_component_slot } from "$paraglide/messages/docs_component_slot.js";
import { docs_component_slots } from "$paraglide/messages/docs_component_slots.js";
import { docs_component_type } from "$paraglide/messages/docs_component_type.js";
import { docs_preview_dark } from "$paraglide/messages/docs_preview_dark.js";
import { docs_preview_direction } from "$paraglide/messages/docs_preview_direction.js";
import { docs_preview_full } from "$paraglide/messages/docs_preview_full.js";
import { docs_preview_kit } from "$paraglide/messages/docs_preview_kit.js";
import { docs_preview_light } from "$paraglide/messages/docs_preview_light.js";
import { docs_preview_narrow } from "$paraglide/messages/docs_preview_narrow.js";
import { docs_preview_preview } from "$paraglide/messages/docs_preview_preview.js";
import { docs_preview_svelte_only } from "$paraglide/messages/docs_preview_svelte_only.js";
import { docs_preview_tabs } from "$paraglide/messages/docs_preview_tabs.js";
import { docs_preview_theme } from "$paraglide/messages/docs_preview_theme.js";
import { docs_preview_width } from "$paraglide/messages/docs_preview_width.js";
import { docs_shell_contents } from "$paraglide/messages/docs_shell_contents.js";
import { docs_shell_menu } from "$paraglide/messages/docs_shell_menu.js";
import propsJson from "#src/data/props.json";
import { docsGroupTitle, docsPageTitle, localizeDocsPage } from "#src/lib/docs-i18n.ts";
import site from "#src/site.ts";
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

export function localizedDocsHref(path: string, locale: string): string {
  return localizedHrefFor(locale, {
    locales,
    baseLocale,
    basePath: site.basePath,
    trailingSlash: site.trailingSlash,
  })(path);
}

export function previewCopy() {
  return {
    tabs: docs_preview_tabs(),
    preview: docs_preview_preview(),
    svelte: "Svelte",
    astro: "Astro",
    svelteOnly: docs_preview_svelte_only(),
    kit: docs_preview_kit(),
    direction: docs_preview_direction(),
    theme: docs_preview_theme(),
    ltr: "LTR",
    rtl: "RTL",
    light: docs_preview_light(),
    dark: docs_preview_dark(),
    width: docs_preview_width(),
    full: docs_preview_full(),
    narrow: docs_preview_narrow(),
  };
}

export function componentCopy() {
  return {
    recipes: docs_component_recipes(),
    need: docs_component_need(),
    compose: docs_component_compose(),
    replaces: docs_component_replaces(),
    props: docs_component_props(),
    prop: docs_component_prop(),
    type: docs_component_type(),
    defaultValue: docs_component_default(),
    optional: docs_component_optional(),
    required: docs_component_required(),
    requirement: docs_component_requirement(),
    copyLink: docs_component_copy_link(),
    copiedLink: docs_component_copied(),
    importLabel: docs_component_import(),
    slots: docs_component_slots(),
    slot: docs_component_slot(),
    piece: docs_component_piece(),
    framework: docs_component_framework(),
    both: "Svelte, Astro",
    allRecipes: docs_component_all_recipes(),
    invariants: docs_component_invariants(),
    noRecipes: docs_component_no_recipes(),
    noProps: docs_component_no_props(),
    noInvariants: docs_component_no_invariants(),
    doNot: docs_component_do_not(),
  };
}

export function guideCopy() {
  return {
    framework: docs_component_framework(),
  };
}

export function shellCopy() {
  return {
    menu: docs_shell_menu(),
    contents: docs_shell_contents(),
  };
}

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

const registryByHref = new Map(registry.pages.map((entry) => [entry.href, entry]));
const docsPagesBySlug = new Map(docsPages().map((page) => [page.slug, page]));
let builtSlugsCache: Set<string> | undefined;
let orderedCache: { group: string; page: (typeof DOCS_GROUPS)[number]["pages"][number] }[] | undefined;
const sidebarMenuCache = new Map<string, DocsMenuGroup[]>();
const searchItemsCache = new Map<string, DocsSearchItem[]>();

export function builtComponentSlugs(): Set<string> {
  builtSlugsCache ??= new Set(componentPages().map((page) => page.slug));
  return builtSlugsCache;
}

export function isBuiltDocsPage(page: { slug: string; href: string }): boolean {
  return !page.href.startsWith("/docs/components/") || builtComponentSlugs().has(page.slug);
}

export function foundationPages(): DocsPage[] {
  return docsPages().filter((page) => page.kind === "foundation" && pageExists(page.kind, page.slug));
}

export function sidebarMenu(locale: string = baseLocale): DocsMenuGroup[] {
  const cached = sidebarMenuCache.get(locale);
  if (cached) return cached;
  const menu = DOCS_GROUPS.flatMap((group) => {
    const pages = group.pages
      .filter((page) => pageExists(page.kind, page.slug))
      .map((page) => ({ title: docsPageTitle(page.slug, page.title, locale), slug: page.slug }));
    return pages.length > 0 ? [{ group: docsGroupTitle(group.title, locale), pages }] : [];
  });
  sidebarMenuCache.set(locale, menu);
  return menu;
}

function orderedDocsPages(): { group: string; page: (typeof DOCS_GROUPS)[number]["pages"][number] }[] {
  orderedCache ??= DOCS_GROUPS.flatMap((group) =>
    group.pages.filter((page) => pageExists(page.kind, page.slug)).map((page) => ({ group: group.title, page })),
  );
  return orderedCache;
}

function docsSearchLede(full: DocsPage | undefined): string | undefined {
  if (!full) return undefined;
  if (full.visual !== "") return full.visual;
  const pieceNames = full.pieces.map((piece) => piece.name).join(", ");
  if (pieceNames !== "") return pieceNames;
  const sectionTitles = full.sections.map((section) => section.title).join(", ");
  return sectionTitles !== "" ? sectionTitles : undefined;
}

export function docsSearchItems(locale: string = baseLocale): DocsSearchItem[] {
  const cached = searchItemsCache.get(locale);
  if (cached) return cached;
  const items = orderedDocsPages().map(({ group, page }) => {
    const full = docsPagesBySlug.get(page.slug);
    return {
      title: docsPageTitle(page.slug, page.title, locale),
      href: localizedDocsHref(page.href, locale),
      slug: page.slug,
      locale,
      group: docsGroupTitle(group, locale),
      lede: docsSearchLede(full ? localizeDocsPage(full, locale) : undefined),
    };
  });
  searchItemsCache.set(locale, items);
  return items;
}

export function docsNeighbors(
  slug: string,
  locale: string = baseLocale,
): {
  prev?: { title: string; href: string };
  next?: { title: string; href: string };
} {
  const ordered = orderedDocsPages();
  const index = ordered.findIndex((entry) => entry.page.slug === slug);
  if (index === -1) return {};
  const before = ordered[index - 1]?.page;
  const after = ordered[index + 1]?.page;
  return {
    prev: before
      ? { title: docsPageTitle(before.slug, before.title, locale), href: localizedDocsHref(before.href, locale) }
      : undefined,
    next: after
      ? { title: docsPageTitle(after.slug, after.title, locale), href: localizedDocsHref(after.href, locale) }
      : undefined,
  };
}

export function hrefForSlug(slug: string, locale: string = baseLocale): string {
  const href = docsPagesBySlug.get(slug)?.href ?? "/docs/";
  return localizedDocsHref(href, locale);
}

const IMPORT_ENTRY_PATTERN = /^(svelte|astro)\s+`([^`]+)`$/i;

export function importFiles(page: DocsPage): CodeFile[] {
  const line = registryByHref.get(page.href)?.importLine;
  if (!line || !line.startsWith("Import:")) return [];
  return line
    .slice("Import:".length)
    .split("·")
    .flatMap((part) => {
      const match = IMPORT_ENTRY_PATTERN.exec(part.trim());
      if (!match) return [];
      const [, framework, code] = match;
      if (!framework || !code) return [];
      const label = framework.toLowerCase() === "svelte" ? "Svelte" : "Astro";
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
    return slots.map((name) => ({ name, frameworks: "Svelte, Astro" }));
  }
  const byName = new Map<string, Set<string>>();
  addFrameworkSlots(byName, slots.svelte, "Svelte");
  addFrameworkSlots(byName, slots.astro, "Astro");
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
