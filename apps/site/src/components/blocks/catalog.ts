import { APP_TEMPLATES, BLOCK_GROUPS, kebab } from "@hmziqrs/brand-roster/docs";
import fixtureFile from "@hmziqrs/brand-roster/markup-fixtures.json";
import pieceFile from "@hmziqrs/brand-roster/pieces.json";
import registryFile from "@hmziqrs/brand-roster/registry.json";

export const REGISTRY_BASE = "https://hmziqrs.github.io/brand";

export const blockCopy = {
  preview: "Preview",
  previewWidth: "Preview width",
  previewMissing: "Preview not available",
  fullWidth: "Full width",
  px: "px",
  use: "Use it",
  composes: "Composes",
} as const;

const NOT_YET = "not yet";

export type Fixture = {
  props?: Record<string, unknown>;
  slots?: Record<string, string>;
  functions?: Record<string, string>;
  wrap?: string;
  skip?: string;
};

export type Install = { kit: "Svelte" | "Astro"; command: string };

export type Entry = {
  name: string;
  category: string;
  slug: string | undefined;
  href: string | undefined;
  visual: string;
  composes: readonly string[];
  svelteImport: string | undefined;
  astroImport: string | undefined;
  installs: readonly Install[];
  fixture: Fixture | undefined;
  previewable: boolean;
  astroPreviewable: boolean;
  sveltePreviewable: boolean;
  variants: readonly Variant[];
};

export type Variant = { label: string; caption: string; fixture: Fixture };

export type Category = { slug: string; title: string; entries: readonly Entry[] };

const fixtures = fixtureFile.fixtures as Record<string, Fixture>;
const pieceByName = new Map(pieceFile.pieces.map((piece) => [piece.name, piece] as const));
const registryByName = new Map(registryFile.pieces.map((piece) => [piece.name, piece] as const));

const VARIANT_PREVIEWS: Record<string, { caption: string; labels: readonly string[] }> = {
  SiteFooter: { caption: "Backdrop", labels: ["material", "dot", "glyph", "heat", "voxel", "hatch"] },
  PostArticle: { caption: "Contents side", labels: ["right"] },
};

export { kebab };

const itemOrUndefined = (item: string): string | undefined => (item === NOT_YET ? undefined : item);

function variantsOf(name: string): Variant[] {
  const preview = VARIANT_PREVIEWS[name];
  return (preview?.labels ?? []).map((label) => {
    const variant = fixtures[`${name}#${label}`];
    if (!variant) throw new Error(`Preview variant ${name}#${label} is missing from markup-fixtures.json.`);
    return { label, caption: preview?.caption ?? "", fixture: variant };
  });
}

function rosterEntry(category: string, name: string): Entry {
  const piece = pieceByName.get(name);
  const registry = registryByName.get(name);
  if (!piece || !registry) throw new Error(`Block ${name} is missing from pieces.json or registry.json.`);
  const svelteItem = itemOrUndefined(piece.svelteItem);
  const astroItem = itemOrUndefined(piece.astroItem);
  const slug = svelteItem ?? kebab(name);
  const fixture = fixtures[name];
  const astroPreviewable = fixture !== undefined && fixture.wrap === undefined && fixture.functions === undefined;
  const sveltePreviewable = astroPreviewable && (fixture?.skip === undefined || registry.astro.import === null);
  const variants = variantsOf(name);
  const installs: Install[] = [];
  if (svelteItem)
    installs.push({
      kit: "Svelte",
      command: `bunx shadcn-svelte@latest add ${REGISTRY_BASE}/r/svelte/${svelteItem}.json`,
    });
  if (astroItem)
    installs.push({ kit: "Astro", command: `bunx shadcn@latest add ${REGISTRY_BASE}/r/astro/${astroItem}.json` });
  return {
    name,
    category,
    slug,
    href: `/blocks/${category}/${slug}/`,
    visual: piece.visual,
    composes: registry.composes,
    svelteImport: registry.svelte.import ?? undefined,
    astroImport: registry.astro.import ?? undefined,
    installs,
    fixture,
    previewable: astroPreviewable || sveltePreviewable,
    astroPreviewable,
    sveltePreviewable,
    variants,
  };
}

function templateEntry(name: string): Entry {
  const slug = kebab(name);
  return {
    name,
    category: "templates",
    slug,
    href: `/blocks/templates/${slug}/`,
    visual: "App template. Not in the kit yet: no registry item.",
    composes: [],
    svelteImport: undefined,
    astroImport: undefined,
    installs: [],
    fixture: undefined,
    previewable: true,
    astroPreviewable: true,
    sveltePreviewable: true,
    variants: [],
  };
}

function buildCategories(): Category[] {
  const categories = BLOCK_GROUPS.map((group) => ({
    slug: group.slug,
    title: group.title,
    entries: group.pieces.map((name) => rosterEntry(group.slug, name)),
  }));
  for (const category of categories) {
    if (category.slug === "templates") {
      category.entries = [...category.entries, ...APP_TEMPLATES.map((name) => templateEntry(name))];
    }
    const seen = new Set<string>();
    for (const entry of category.entries) {
      const key = entry.slug ?? entry.name;
      if (seen.has(key)) throw new Error(`Duplicate block slug ${key} in ${category.slug}.`);
      seen.add(key);
    }
  }
  return categories;
}

export const CATEGORIES: readonly Category[] = buildCategories();

export function categoryBySlug(slug: string): Category | undefined {
  return CATEGORIES.find((category) => category.slug === slug);
}

export function blockCount(): number {
  return CATEGORIES.reduce((total, category) => total + category.entries.length, 0);
}

const plainValue = (value: unknown): value is string => typeof value === "string" && !value.includes('"');

const attributes = (props: Record<string, unknown> = {}): string =>
  Object.entries(props)
    .map(([key, value]) => ` ${key}=${plainValue(value) ? `"${value}"` : `{${JSON.stringify(value)}}`}`)
    .join("");

export function astroSnippet(entry: Entry): string {
  const slots = Object.entries(entry.fixture?.slots ?? {});
  const open = `<${entry.name}${attributes(entry.fixture?.props)}`;
  const lines = slots.map(([slot, html]) =>
    slot === "default" ? html : `<Fragment slot="${slot}">${html}</Fragment>`,
  );
  const code =
    lines.length === 0 ? `${open} />` : `${open}>\n${lines.map((line) => `  ${line}`).join("\n")}\n</${entry.name}>`;
  return [entry.astroImport, code].filter(Boolean).join("\n\n");
}

export function svelteSnippet(entry: Entry): string {
  const slots = Object.entries(entry.fixture?.slots ?? {});
  const open = `<${entry.name}${attributes(entry.fixture?.props)}`;
  const lines = slots.map(([slot, html]) => (slot === "default" ? html : `{#snippet ${slot}()}${html}{/snippet}`));
  const code =
    lines.length === 0 ? `${open} />` : `${open}>\n${lines.map((line) => `  ${line}`).join("\n")}\n</${entry.name}>`;
  return [entry.svelteImport, code].filter(Boolean).join("\n\n");
}
