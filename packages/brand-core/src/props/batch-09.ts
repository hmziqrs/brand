export type NoticeProps = {
  tone?: "info" | "success" | "warning" | "destructive";
  title: string;
};

export type OutlineCardProps = {
  /** Makes the whole card a link. */
  href?: string;
};

export type PersonalHeroProps = {
  name: string;
  treatment?: "plain" | "dot";
  role: string;
  line: string;
};

export type PictureGridProps = {
  href?: string;
  /** The pills' label for screen readers ("Where it runs"); set it to show the pills. */
  filter?: string;
  all?: string;
};

export type PictureSectionProps = {
  kicker?: string;
  title: string;
  accent?: string;
  lede?: string;
  href?: string;
  filter?: string;
};

export type PixelNameProps = {
  text: string;
  /** Screen-reader text; defaults to the text itself. */
  label?: string;
  look?: "dots" | "glyphs";
  /** Pixels. */
  pitch?: number;
  /** Pixels. */
  min?: number;
  /** How many cells across at most, before the cells shrink toward `min`. */
  cols?: number;
  /** Pixels. */
  reach?: number;
};

export type PricingCardProps = {
  /** Index into the tier's lists. Every mode is rendered; the page's switch picks which shows. */
  mode?: number;
  href?: string;
};

export type ProductHeroProps = {
  title: string;
  accent?: string;
  lede: string;
  install?: string;
  installLabel?: string;
  layout?: "split" | "centered";
};
