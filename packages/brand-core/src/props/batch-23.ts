import type { ChangeRelease, ChangeSpots } from "../changelog";
import type { Tone } from "../tones";
import type { FooterColumn, Link } from "../vocabulary";

export type HeroProps = {
  /** The h1. The `title` slot still works for one release. */
  title?: string;
  /** The part of the title in oxide; it must appear in the title. */
  accent?: string;
  /** The paragraph under the title. The `lede` slot still works for one release. */
  lede?: string;
  /** The hero rings' seed, beside the words from md up; default the site's id. `false` draws none. An `aside` slot takes their place. */
  rings?: string | false;
  asideSize?: "half" | "wide";
};

export type MaterialFooterProps = {
  site: string;
  /** After the wordmark in small type: "by Acme". */
  maker?: string;
  /** The wordmark's link. Defaults to the site's home page. */
  href?: string;
  tagline: string;
  columns: FooterColumn[];
  cta?: { title: string; primary: { label: string; href: string }; secondary?: { label: string; href: string } };
  status?: string;
  /** The legal line. Defaults to the site config's, with the year worked out at build time. */
  legal?: string;
  /** The kit's credit line after the legal text, from the site config's `credit`. `false` hides it here. */
  credit?: boolean;
  aside?: string;
  preset?: string;
};

export type ReleaseDeskProps = {
  /** Newest first. */
  releases: ChangeRelease[];
  title: string;
  accent?: string;
  lede: string;
  preset?: string;
  windowTitle: string;
  /** `[value, label]`. */
  numbers?: [string, string][];
  filters?: boolean;
  /** How many releases stay open; the rest fold to their first change. */
  open?: number;
  spots?: ChangeSpots;
  links?: Link[];
  search?: string;
  /** The "Latest v1.2 · Nov 3, 2026" line under the hero's lede. Default true. */
  latest?: boolean;
};

export type SearchBoxProps = {
  label: string;
  value?: string;
  name?: string;
};

export type TopicChipsProps = {
  items: readonly string[];
  value?: string;
  tone?: (item: string) => Tone | undefined;
};

export type VoxelFooterProps = {
  site: string;
  /** After the wordmark in small type: "by Acme". */
  maker?: string;
  /** The wordmark's link. Defaults to the site's home page. */
  href?: string;
  tagline: string;
  columns: FooterColumn[];
  eyebrow?: string;
  cta?: { title: string; primary: { label: string; href: string }; secondary?: { label: string; href: string } };
  command?: string;
  /** The legal line. Defaults to the site config's, with the year worked out at build time. */
  legal?: string;
  /** The kit's credit line after the legal text, from the site config's `credit`. `false` hides it here. */
  credit?: boolean;
};

export type ConfirmActionProps = {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "destructive" | "default";
  /** The reader must type this exactly to enable the confirm button. */
  confirmText?: string;
  successMessage?: string;
};

export type PageIntroProps = {
  /** The page's h1. Nothing sits above it. */
  title?: string;
  /** The part of the title in oxide; it must appear in the title. */
  accent?: string;
  /** The paragraph under the title: counts, dates and versions go here, never above the title. */
  lede?: string;
  /** One small line under the lede ("Updated May 20, 2026"). */
  note?: string;
  /** "title" for a page (`text-title`, the default), "headline" for a long title people read. */
  size?: "title" | "headline";
};
