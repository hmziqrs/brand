import { defineSite, type Site } from "@hmziqrs/brand-core/site";

let current: Site | undefined;

export function setBrandSite(site: Site): void {
  current = site;
}

export function brandSite(): Site {
  return (current ??= defineSite({ id: "site", url: "https://example.com" }));
}
