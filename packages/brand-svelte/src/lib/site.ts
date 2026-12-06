import { defineSite, type Site } from "@hmziq/brand-core/site";
import type { KitStrings } from "@hmziq/brand-core/strings";

let current: Site | undefined;

export function setBrandSite(site: Site): void {
	current = site;
}

export function brandSite(): Site {
	return (current ??= defineSite({ id: "site", url: "https://example.com" }));
}

export function brandStrings(): KitStrings {
	return brandSite().strings;
}
