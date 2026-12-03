import type { Snippet } from "svelte";

export type DetailItem = {
	label: Snippet | string;
	/** Undefined shows "Not set". */
	value?: Snippet | string;
	copy?: string;
	mono?: boolean;
};
