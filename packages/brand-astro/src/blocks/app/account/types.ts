export type { Workspace } from "@hmziq/brand-core/data";
import type { AstroPiece } from "#brand/utils.ts";

export type Theme = "light" | "dark" | "system";

export type UserMenuItem = {
  label: string;
  href: string;
  icon?: AstroPiece;
};
