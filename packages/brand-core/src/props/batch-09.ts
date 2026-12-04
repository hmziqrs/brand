export type NoticeProps = {
  tone?: "info" | "success" | "warning" | "destructive";
  title: string;
};

export type OutlineCardProps = {
  /** Makes the whole card a link. */
  href?: string;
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

export type ProductHeroProps = {
  title: string;
  accent?: string;
  lede: string;
  install?: string;
  installLabel?: string;
  layout?: "split" | "centered";
};
