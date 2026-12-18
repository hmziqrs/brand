import { DOCS_GROUPS, docsPages, importSegments, type DocsPage, type PropsTable } from "@hmziqrs/brand-roster/docs";
import registry from "@hmziqrs/brand-roster/registry.json";
import type { DocsMenuGroup } from "@hmziqrs/brand-core/docs-reference";
import propsJson from "../../data/props.json";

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
} as const;

export const componentCopy = {
  recipes: "Recipes",
  need: "Need",
  compose: "Compose",
  replaces: "Replaces",
  props: "Props",
  prop: "Prop",
  type: "Type",
  optional: "Optional",
  required: "Required",
  requirement: "Requirement",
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

export function hrefForSlug(slug: string): string {
  return docsPages().find((page) => page.slug === slug)?.href ?? "/docs/";
}

export function importParts(page: DocsPage): { code: boolean; text: string }[] {
  const line = registry.pages.find((entry) => entry.href === page.href)?.importLine;
  return line ? importSegments(line) : [];
}

export function propTables(page: DocsPage): { type: string; rows: PropsTable[string] }[] {
  return page.props.flatMap((type) => {
    const rows = props[type];
    return rows ? [{ type, rows }] : [];
  });
}
