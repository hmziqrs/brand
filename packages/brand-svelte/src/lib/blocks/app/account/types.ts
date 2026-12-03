import type { Icon } from "$brand/blocks/app/shell/types.js";

/** `symbol` is two letters, shown by the Mark. */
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
	icon?: Icon;
};
