/** The arrow follows the direction; the color follows whether that move is good (up by default, down for bounce rate and load time). */
export type MetricTrendProps = {
  /** A fraction: 0.12 means +12%. */
  change: number;
  /** Which direction is the good one. "neither" is always grey. */
  good?: "up" | "down" | "neither";
  /** How the change is written: a share (×100, "%"), whole points, or a plain number. */
  format?: "percent" | "points" | "number";
  comparison?: string;
};
