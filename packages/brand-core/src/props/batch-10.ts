export type ProductWindowProps = {
  preset?: string;
  panel?: boolean;
  chrome?: boolean;
  title?: string;
  live?: boolean;
};

export type ProjectRowsProps = {
  href?: string;
  explore?: string;
  label?: string;
};

export type ProjectsSectionProps = {
  kicker?: string;
  title: string;
  accent?: string;
  lede?: string;
  href?: string;
};

export type PullQuoteProps = {
  variant?: "margin" | "left" | "ring" | "signed" | "tldr" | "oxide";
  /** The quote repeats a line from the text, so screen readers skip it. */
  repeated?: boolean;
  /** For `signed` and `tldr`: who said it, e.g. "the lab's README". For `oxide`: the caption, From this post when left out. */
  sign?: string;
};

export type ReleaseHeadProps = {
  /** h3 inside a timeline item; h2 for the latest release, on its own. */
  level?: 2 | 3;
  /** Written out ("Nov 3, 2026") in a `<time>`. */
  longDate?: boolean;
};

export type ReleasePictureProps = {
  tag: string;
  caption: string;
  /** A line drawing that fills a 16:10 frame. */
  drawing?: boolean;
};
