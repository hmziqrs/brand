import type { AstroPiece } from "#brand/utils.ts";

export type NavItem = {
  label: string;
  href: string;
  icon?: AstroPiece;
  /** A count or a Tag, at the right of the row: named slot `badge` on the page's item. */
  badge?: boolean;
  /** Active only on an exact match, for a section's index page. */
  exact?: boolean;
  items?: NavItem[];
};

export type NavGroup = {
  label?: string;
  items: NavItem[];
};

/** A crumb of where the page sits: the last one is the page itself, with no href. */
export type Crumb = { label: string; href?: string };
