import type { Component, Snippet } from "svelte";

export type Icon = Component<{ class?: string }>;

export type NavItem = {
	label: string;
	href: string;
	icon?: Icon;
	badge?: Snippet;
	/** Active only on an exact match. */
	exact?: boolean;
	items?: NavItem[];
};

export type NavGroup = {
	label?: string;
	items: NavItem[];
};

/** A crumb of where the page sits: the last one is the page itself, with no href. */
export type Crumb = { label: string; href?: string };
