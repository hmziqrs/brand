import type { Tone } from "../tones";
import type { LegalDoc } from "../legal-page";

export type HeroTitleProps = {
  /** "default" is the home page's `text-display`; "compact" a page title's `text-title`. */
  size?: "default" | "compact";
};

export type HorizonRingsProps = {
  seed: string;
  awake?: boolean;
  label?: string;
  /** Ripples only while awake; CSS turns it off under reduced motion. */
  ripple?: boolean;
  paused?: boolean;
};

export type IconTileProps = {
  /** Leave it out for the default: an orange icon in a thin outline, no fill. */
  tone?: Tone;
};

export type KindTagProps = {
  count?: number;
  /** Overrides the kind's color. */
  tone?: Tone;
};

export type LegalPageProps = {
  /** One or more documents. With more than one, a row of buttons under the title switches between them. */
  docs: LegalDoc[];
};
