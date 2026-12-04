import type { LiveTileKind, LiveTileSnapshot } from "../live";
import type { PricingCompareData, PricingTier } from "../data";
import type { RingMotion, RingPreset } from "../motion/rings";

export type LiveWidgetProps = {
  snapshot?: LiveTileSnapshot;
  kind?: LiveTileKind;
  autoplay?: boolean;
  presentation?: "widget" | "activity" | "notification";
  group?: string;
};

export type PricingCompareProps = {
  tiers: PricingTier[];
  compare: PricingCompareData;
  /** Index into the tier's lists. Every mode is rendered; the page's switch picks which shows. */
  mode?: number;
  href?: string;
  /** The id of the differences switch; give each table on a page its own. */
  id?: string;
};

export type QuestionProps = {
  /** Open by default; the reader can close it. */
  open?: boolean;
  /** Numbered lists show 01, 02… in orange instead of the ring. */
  number?: number;
  topic?: string;
  question?: string;
};

export type RecordSheetProps = {
  title: string;
  description?: string;
  dirty: boolean;
  pending: boolean;
  error?: string;
  submitLabel?: string;
  /** The id of the page's <form> in the body; the footer's Save submits it. */
  formId: string;
};

export type RingsProps = {
  /** Same name, same rings. */
  seed: string;
  label?: string;
  /**
   * Preset ("ripple-turn", "turn", …) or your own mix of the orange and gray rings.
   * Still by default, and always still under reduced motion.
   */
  motion?: RingPreset | RingMotion;
  paused?: boolean;
  thin?: boolean;
  /** 1 as designed; 2 takes twice as long, 0.5 half as long. */
  speed?: number;
};

export type SegmentedProps = {
  label: string;
  options: readonly { value: string; label: string }[];
  value: string;
};

export type SettingRowProps = {
  label: string;
  description?: string;
  for?: string;
  /** `horizontal` puts the label beside the control; `vertical` stacks it above. */
  orientation?: "horizontal" | "vertical";
  error?: string;
  status?: "idle" | "saving" | "saved" | "error";
};

export type SettingsSectionProps = {
  title: string;
  description?: string;
  /** `default` or `destructive` (outline). */
  tone?: "default" | "destructive";
};
