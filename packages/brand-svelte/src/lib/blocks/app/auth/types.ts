export type { FormResult, PasswordRule } from "@hmziq/brand-core/data";
import type { Snippet } from "svelte";
import type { AuthProvider } from "@hmziq/brand-core/data";

export type Provider = AuthProvider & {
	/** A snippet, or a simple-icons path as in the Astro kit. */
	icon: Snippet | { path: string };
};
