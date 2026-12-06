export type { FormResult, PasswordRule } from "@hmziq/brand-core/data";
import type { Snippet } from "svelte";
import type { AuthProvider } from "@hmziq/brand-core/data";

export type Provider = AuthProvider & {
	icon: Snippet | { path: string };
};
