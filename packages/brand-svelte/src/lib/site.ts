/**
 * The site config for the Svelte kit. Svelte pieces take every value as a
 * prop; the few site-wide things (the chrome words, the credit line, the
 * family row) fall back to the site set here, and to neutral defaults when
 * no site is set.
 *
 * Call `setBrandSite(site)` once, before the first render: in a SvelteKit
 * app, at the top of `src/routes/+layout.ts` (or the root layout's script),
 * with `site` from `defineSite({...})` in `@hmziq/brand-core/site`.
 */
import { defineSite, type Site } from "@hmziq/brand-core/site";
import type { KitStrings } from "@hmziq/brand-core/strings";

let current: Site | undefined;

/** Sets the site every Svelte piece falls back to. */
export function setBrandSite(site: Site): void {
	current = site;
}

/** The site set with `setBrandSite`, or a neutral one. */
export function brandSite(): Site {
	return (current ??= defineSite({ id: "site", url: "https://example.com" }));
}

/** The chrome words: the kit's defaults with the site's overrides. */
export function brandStrings(): KitStrings {
	return brandSite().strings;
}
