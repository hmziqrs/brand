import type { LineArtKind } from "../motion/line-art";
import type { HeadingLevel, Picture, Side, Social } from "../vocabulary";
import type { SiteFooterProps } from "./drift";

export type PictureCardProps = {
  title: string;
  /** One line under the title. */
  summary?: string;
  /** @deprecated Use `summary`. */
  dek?: string;
  meta?: string;
  tag?: string;
  /** The item's own picture; wins over `art`. */
  image?: Picture;
  art?: LineArtKind;
  href?: string;
  /** The title's heading level; default h3. */
  as?: HeadingLevel;
  /** md (default), lg for a pair of leads, xl for the one post a page starts with, row for a list. */
  size?: "md" | "lg" | "xl" | "row";
  /** split puts the picture beside the words from lg up. */
  layout?: "stack" | "split";
  /** Which side the picture sits on in a split or row. */
  picture?: Side;
  /** A "Read the post" line with an arrow. */
  more?: string;
  /** Loading for the image: "eager" for the first card on a page. */
  loading?: "lazy" | "eager";
};

export type CalmFooterProps = Omit<SiteFooterProps, "variant" | "socials"> & {
  /** Default: the site config's socials. `{ label, href }` items still work (deprecated). */
  socials?: readonly (Social | { label: string; href: string })[];
};
