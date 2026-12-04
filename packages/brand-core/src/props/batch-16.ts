import type { LiveTileKind, LiveTileSnapshot } from "../live";

export type FilterChipProps = {
  label: string;
  /** The URL param the filter writes: "role". */
  name: string;
  options: { value: string; label: string; count?: number }[];
  value: string[];
  multiple?: boolean;
  /** A searchable list; defaults to on over eight options. */
  searchable?: boolean;
  removeHref: string;
};

export type FooterSocialsProps = {
  /** @deprecated Use `socials`. The platform comes from the label or the URL. */
  links?: readonly { label: string; href: string }[];
};

export type LegalSectionProps = {
  /** The section's number in the document, 1-based, written 01, 02… in oxide. */
  n: number;
  title: string;
  /** Put before the title's slug in the heading's id ("privacy-scope"). "" leaves the slug bare. */
  prefix?: string;
  /** The heading's id in full, in place of the prefix and slug. */
  headingId?: string;
};

export type LinkBarProps = {
  url: string;
  /** The button's words. Default: the site's `strings.share.copy`. */
  label?: string;
};

export type LiveNotificationProps = {
  snapshot?: LiveTileSnapshot;
  kind?: LiveTileKind;
  autoplay?: boolean;
  group?: string;
};
