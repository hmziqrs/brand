import type { BookTone } from "../data";
import type { ThemeMode } from "../theme";
import type { Tone } from "../tones";

export type StatCardProps = {
  label: string;
  /** Already formatted: "48,210", "42.1%", "1.8 s". */
  value: string;
  hint?: string;
  href?: string;
  status?: "pending" | "error" | "success";
  /** With no JavaScript, "Try again" is a link: the same URL, asked for again. */
  retryHref?: string;
};

export type StepsSectionProps = {
  kicker?: string;
  title: string;
  accent?: string;
  lede?: string;
};

export type SummaryBoxProps = {
  /** The box's name, with a ring before it: "TL;DR", "The short version". */
  label?: string;
};

export type TablePaginationProps = {
  /** 1-based. */
  page: number;
  pageSize: number;
  total: number;
  pageHref: (page: number) => string;
  /** Offered as the page size, submitted as per_page. */
  pageSizes?: number[];
  navLabel?: string;
};

export type UserMenuProps = {
  user: { name: string; email: string; avatarUrl?: string };
  theme?: ThemeMode;
};

export type BookProps = {
  title: string;
  eyebrow?: string;
  note?: string;
  tone?: BookTone;
  /** The thickness, as a share of the book's width. */
  depth?: number;
  /** How it sits with the pointer away: turned this many degrees down, then across. */
  rest?: [number, number];
  /** Appended to the title in the button's aria-label. */
  label?: string;
};

export type CatalogSectionProps = {
  title: string;
  /** Must appear in the title. */
  accent?: string;
  tags?: { label: string; tone?: Tone }[];
  lede?: string;
};
