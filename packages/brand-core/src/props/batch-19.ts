import type { DocsMenuGroup } from "../docs-reference";
import type { LiveTileKind, LiveTileSnapshot } from "../live";
import type { LivePageLink, LivePageVariant } from "../live-pages";
import type { NotFoundPageData } from "../not-found-page";
import type { FamilyEntry } from "../vocabulary";

export type DocsNavProps = {
  menu: DocsMenuGroup[];
  current: string;
  go: (key: string) => string;
  query?: string;
};

export type DocsSearchProps = {
  label?: string;
};

export type EmptyStateProps = {
  /** `icon` or `rings`. */
  art?: "icon" | "rings";
  seed?: string;
  title: string;
  /** The title's element: a heading when the empty state is a section of its own, a paragraph inside a card. */
  as?: "h2" | "h3" | "p";
  /** One or two sentences under the title. For a sentence with a link in it, use the `lede` slot instead. */
  lede?: string;
  /** @deprecated Use `lede`. */
  description?: string;
  /** `page`, `section`, or `compact`. */
  size?: "page" | "section" | "compact";
};

export type FooterFamilyProps = {
  /** A family id (or name) to leave out of the row. Default: this site, from the site config. */
  site?: string;
  /** The row's name. Default: the site config's family title. */
  title?: string;
  /** The sites. Default: the site config's family, without this site. */
  sites?: readonly FamilyEntry[];
};

export type LiveActivityProps = {
  snapshot?: LiveTileSnapshot;
  kind?: LiveTileKind;
  autoplay?: boolean;
  group?: string;
};

export type LivePagesProps = {
  variant?: LivePageVariant;
  autoplay?: boolean;
  links?: readonly LivePageLink[];
  /** The header's wordmark. Default: the site config's. */
  wordmark?: string;
};

export type NotFoundPageProps = {
  /** The page's words. Only `title` and `lede` are required; every other part shows when given. */
  data: NotFoundPageData;
  /** Beside the words: the status drawn in dots (the default), the site's rings, or nothing. */
  art?: "dots" | "rings" | false;
  /** What the rings are drawn from (`art="rings"`); default the site's id. */
  seed?: string;
};
