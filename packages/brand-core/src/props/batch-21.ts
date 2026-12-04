import type { ChangeRelease } from "../changelog";
import type { Link } from "../vocabulary";

export type ReleaseTimelineProps = {
  releases: ChangeRelease[];
  /** How many releases from the top to leave out (shown elsewhere). */
  skip?: number;
  /** A line down the side that fills as you read, with a node per release. */
  rail?: boolean;
  /** The version whose node is filled. */
  latest?: string;
};

export type RowCheckboxProps = {
  checked?: boolean;
  label: string;
};

export type SectionHeadProps = {
  /** A short line over the h2 in oxide. Only a section's h2 has one, never a page's h1. */
  kicker?: string;
  title: string;
  /** Must appear in the title. */
  accent?: string;
  /** One sentence under the title, muted. */
  lede?: string;
  /** lg is a section h2 (`text-section`); md a smaller one. */
  size?: "lg" | "md";
  layout?: "split" | "stack" | "center";
  /** Defaults: h2 for lg, h3 for md. */
  as?: "h2" | "h3";
  /** The heading's id, so a section can point `aria-labelledby` at it. */
  id?: string;
  /** An arrow link in the aside ("All posts"). */
  more?: Link;
  titleClass?: string;
};

export type SelectAllCheckboxProps = {
  checked?: boolean;
  indeterminate?: boolean;
  label?: string;
};

export type SurfaceBentoProps = {
  kicker?: string;
  title: string;
  accent?: string;
  lede?: string;
  size?: "lg" | "md";
  card?: { status?: string; title: string; body?: string; seed?: string };
  href?: string;
};

export type SurfaceTileProps = {
  preset: string;
  title: string;
  body: string;
  tag?: string;
  href?: string;
};

export type TerminalWindowProps = {
  title: string;
};

export type BulkActionBarProps = {
  count: number;
  total?: number;
};
