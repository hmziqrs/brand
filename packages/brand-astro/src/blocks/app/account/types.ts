import type { AstroPiece } from "#brand/utils.ts";

/** A workspace the switcher offers. `symbol` is the two letters the Mark shows. */
export type Workspace = {
  id: string;
  name: string;
  symbol: string;
  href: string;
};

export type Theme = "light" | "dark" | "system";

export type UserMenuItem = {
  label: string;
  href: string;
  icon?: AstroPiece;
};
