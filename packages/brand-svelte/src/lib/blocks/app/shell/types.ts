export type { Crumb } from "@hmziq/brand-core/data";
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
