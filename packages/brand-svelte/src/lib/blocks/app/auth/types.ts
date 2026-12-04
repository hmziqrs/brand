export type { FormResult, PasswordRule } from "@hmziq/brand-core/data";
import type { Snippet } from "svelte";

/** `href` starts that provider's sign-in. */
export type Provider = {
	id: string;
	label: string;
	icon: Snippet;
	href: string;
};
