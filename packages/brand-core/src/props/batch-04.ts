import type { DocsBlock, DocsSiteData } from "../docs-reference";

export type DataStateProps = {
  status: "pending" | "error" | "success";
  isEmpty?: boolean;
  /** Nothing shows while pending has lasted under this long. */
  delay?: number;
  loadingLabel?: string;
};

export type DataTableProps = {
  columns: string[];
  rows: string[][];
  variant?: "accent" | "lines";
  /** Leading columns that hold names: text color, one line. */
  names?: number;
  /** The column that matters, washed in orange in the accent style. The last one by default. */
  accent?: number;
};

export type DetailListProps = {
  /** `rows`: label left of value, stacked below sm. `grid`: label above value. */
  layout?: "rows" | "grid";
  /** The grid's columns from sm: 2 (default) or 3. */
  columns?: 2 | 3;
};

export type DiagonalHatchProps = {
  variant?: "corner" | "frame";
  /** Pixels. */
  spacing?: number;
  /** Degrees. */
  angle?: number;
  /** Pixels (corner 190, frame 200). */
  reach?: number;
  /** 0–1 (corner 0.38, frame 0.4). */
  bend?: number;
};

export type DitherNameProps = {
  name: string;
  /** The largest block, in pixels; narrow boxes get smaller blocks. */
  block?: number;
  animate?: boolean;
  hover?: boolean;
};

export type DocsBlocksProps = {
  blocks: DocsBlock[];
  prefix: string;
  html: (s: string) => string;
  codeClass?: string;
};

export type DocsPagerProps = {
  prev?: { title: string; href: string };
  next?: { title: string; href: string };
};

export type DocsReferenceProps = {
  site: DocsSiteData;
  /** Links between pages are `<here>#~<key>`. */
  here?: string;
  prefix?: string;
  /** Sticky header height above the docs; the menu and rail sit under it. */
  offset?: number;
};
