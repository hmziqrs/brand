import bundled from "../../../brand-roster/cli-registry.json";

export type Driver = { aria?: string; slot?: string; use?: string };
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
export type Link = { import: string | null; file?: string | null };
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
  replacedBy: string | null;
  keywords?: readonly string[];
};
export type KitParts = { svelte?: readonly string[]; astro?: readonly string[] };
export type KitSlots = { svelte?: readonly string[]; astro?: readonly string[] };
export type CliPieceDetail = {
  props?: readonly string[];
  parts?: KitParts;
  slots?: KitSlots;
  note?: string;
  example?: { svelte?: string; astro?: string };
};
export type Page = { slug: string; title: string; href: string; md: string };
export type Registry = {
  version: string;
  families: Family[];
  keywords?: Readonly<Record<string, readonly string[]>>;
  types?: Readonly<Record<string, string>>;
  pieceDetails?: Readonly<Record<string, CliPieceDetail>>;
  pieces: Piece[];
  pages: Page[];
};

export const registry: Registry = bundled;

export const siteOrigin = "https://brand.hmziq.rs";

export function docsUrl(path: string): string {
  return `${siteOrigin}${path}`;
}

export function pieceNamed(name: string): Piece | undefined {
  const wanted = name.toLowerCase();
  return registry.pieces.find((piece) => piece.name.toLowerCase() === wanted);
}

export function primitiveOf(family: Family): Piece | undefined {
  return pieceNamed(family.primitive);
}

export function familyById(id: string): Family | undefined {
  const wanted = id.toLowerCase();
  return registry.families.find((family) => family.family.toLowerCase() === wanted);
}

export function pageForDocs(docs: string): Page | undefined {
  const key = pathOnly(docs);
  return registry.pages.find((page) => pathOnly(page.href) === key);
}

export function pageForSlug(slug: string): Page | undefined {
  const wanted = slug.toLowerCase();
  return registry.pages.find((page) => page.slug.toLowerCase() === wanted);
}

function pathOnly(path: string): string {
  return path.replace(/#.*$/, "").replace(/\/?$/, "/");
}
