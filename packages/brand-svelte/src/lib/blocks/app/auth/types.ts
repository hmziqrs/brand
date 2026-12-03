import type { Snippet } from "svelte";

/** Nothing (or undefined) means success. See APP-BLOCKS.md, "Shared rules". */
export type FormResult = { message: string; field?: string } | undefined;

/** `href` starts that provider's sign-in. */
export type Provider = {
	id: string;
	label: string;
	icon: Snippet;
	href: string;
};

/** `pattern` is a regex string. */
export type PasswordRule = { label: string; pattern: string };
