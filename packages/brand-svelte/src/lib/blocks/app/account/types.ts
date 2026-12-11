export type { Workspace } from "@hmziqrs/brand-core/data";
import type { Icon } from "$brand/blocks/app/shell/types.js";

export type Theme = "light" | "dark" | "system";

export type UserMenuItem = {
  label: string;
  href: string;
  icon?: Icon;
};
