import type { RichBlock } from "../rich-blocks";
import type { SceneKind } from "../motion/scenes";

export type ResetPasswordFormProps = {
  pending?: boolean;
  status?: "ready" | "expired" | "invalid" | "done";
  links: { forgotPassword: string; signIn: string };
};

export type ResolveTitleProps = {
  text: string;
  as?: "h1" | "h2" | "p";
};

export type RichBlocksProps = {
  blocks: readonly RichBlock[];
};

export type RingGaugeProps = {
  /** A share from 0 to 1 fills the ring that far. A whole number above 1 splits it into that many segments. */
  value: number;
  /** Which color the filled part draws in. `warning` and `destructive` carry a threshold (UsageMeter); the default is the brand's orange. */
  tone?: "primary" | "warning" | "destructive";
};

export type RowActionsProps = {
  label: string;
};

export type SceneProps = {
  /** Beside the words in a hero: lattice, network, layers. In a thin band: helix, tiles, thread. */
  kind: SceneKind;
  /** The site or project name. The same name always draws the same scene. */
  seed?: string;
  /** The scene's own settings (lattice: atoms, spacing, sizes…), as exported from its tweaker. */
  settings?: Record<string, unknown>;
  /** Pause button. Keep it: motion over five seconds needs a way to stop. */
  controls?: boolean;
  /** One still picture. Scenes are already still for visitors who ask for reduced motion. */
  still?: boolean;
};

export type SceneStageProps = {
  /** Beside the words in a hero: lattice, network, layers. */
  kind?: SceneKind;
  /** The site or project name. The same name always draws the same scene. */
  seed?: string;
  /** The scene's own settings, as exported from its tweaker. */
  settings?: Record<string, unknown>;
};
