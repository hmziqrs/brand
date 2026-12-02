import type { Tone } from "@hmziq/brand-core/tones";

export type DetailTag = { label: string; tone?: Tone; marker?: boolean };

export type DetailItem = {
  label: string;
  /** A missing value shows “Not set” in muted words. */
  value?: string;
  tag?: DetailTag;
  /** Adds a copy button with this text beside the value. */
  copy?: string;
  /** Machine values only: ids, keys, codes. */
  mono?: boolean;
};
