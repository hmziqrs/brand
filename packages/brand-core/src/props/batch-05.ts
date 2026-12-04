import type { FaqPageData } from "../faq-search";

export type DocsTitleProps = {
  title: string;
  lede?: string;
  /** The sections this page sits in: ["Docs", "Getting Started"]. Shown under the title (nothing sits above a page's h1). */
  trail?: string[];
  seed?: string;
  thin?: boolean;
};

export type DotFieldProps = {
  /** Pixels. */
  gap?: number;
  /** Pixels. */
  reach?: number;
};

export type DotNameProps = {
  /** Lowercase letters, digits, - . > _ and ■. */
  word: string;
  /** What screen readers hear; the word itself by default. */
  label?: string;
};

export type DragWindowProps = {
  title: string;
  drag?: boolean;
  /** A selector for the element the window stays inside; its parent when none matches. */
  bounds?: string;
};

export type ExperienceRailProps = {
  kicker?: string;
};

export type FaqPageProps = {
  data: FaqPageData;
};

export type FaqSectionProps = {
  kicker?: string;
};

export type FitWordmarkProps = {
  name: string;
  /** Pixels. */
  max?: number;
};
