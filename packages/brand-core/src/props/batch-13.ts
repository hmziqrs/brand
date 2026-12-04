import type { Tone } from "../tones";

export type StatGridProps = {
  columns?: 2 | 3 | 4;
};

export type StatTileProps = {
  value: string;
  label: string;
  detail?: string;
  tone?: "outline" | "oxide";
  /** Face: sans or dot. */
  digits?: "sans" | "dot";
  accent?: boolean;
  /** Corner rings drawn from this name. */
  rings?: string;
};

export type StatusRingProps = {
  state?: "on" | "off" | "stale";
  color?: string;
};

export type TableSkeletonRowsProps = {
  rows?: number;
  /** Column widths, e.g. ["40%", "20%", "20%", "20%"]. */
  columns: string[];
};

export type TableStateRowProps = {
  colSpan: number;
};

export type TagProps = {
  /** A supporting color or a status. Leave it out for a plain grey tag. */
  tone?: Tone;
  marker?: boolean;
  href?: string;
};

export type TerminalBodyProps = {
  style?: string | Record<string, string>;
};

export type TerminalLineProps = {
  wrap?: boolean;
};
