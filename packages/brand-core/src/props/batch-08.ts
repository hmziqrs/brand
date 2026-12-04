import type { LiveTileKind } from "../live";
import type { LiveBentoPreset, LiveBentoScene } from "../live-carousel";
import type { LogoLook } from "../logo";
import type { LineArtKind } from "../motion/line-art";

export type LineArtProps = {
  kind: LineArtKind;
  /** Map the cursor onto the drawing itself, not its whole host: for a drawing letterboxed in a wider frame, like a post's cover. */
  fit?: boolean;
  /** Answer the cursor's last place even when it is off the host: for a preview that only shows while you point. */
  held?: boolean;
};

export type LiveBentoCardProps = {
  preset?: LiveBentoPreset;
  items?: readonly LiveBentoScene[];
  label?: string;
  autoplay?: boolean;
  glass?: boolean;
  interval?: number;
  initial?: number;
};

export type LiveDemoProps = {
  kind?: LiveTileKind;
  placement?: "all" | "activity" | "notification" | "widget";
  autoplay?: boolean;
};

export type MagazineIndexProps = {
  /** The title of the post to start with, as a split lead under the title. */
  lead?: string;
  topics: readonly string[];
  title: string;
  /** Must appear in the title. */
  accent?: string;
  lede?: string;
};

export type MarkProps = {
  /** The site's two-letter symbol, like Ac for Acme. */
  symbol: string;
  /** Pixels. */
  size?: number;
  /** The shader material the tile wears (`null`: a bare tile). Default: the material of the site config's family entry with this symbol, else bare. */
  material?: string | null;
  /** Look overrides from the logo tweaker; omit for the brand mark. */
  look?: Partial<LogoLook>;
  /** Holds a moving look still where it is. */
  paused?: boolean;
};

export type MarkerProps = {
  filled?: boolean;
};

export type MetricTrendProps = {
  /** A fraction: 0.12 means +12%. */
  change: number;
  /** Which direction is the good one. "neither" is always grey. */
  good?: "up" | "down" | "neither";
  /** How the change is written: a share (×100, "%"), whole points, or a plain number. */
  format?: "percent" | "points" | "number";
  comparison?: string;
};

export type NoResultsProps = {
  query?: string;
  filtered?: boolean;
  clearHref: string;
  noun?: string;
};
