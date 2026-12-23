import { localizedChrome, localizedHrefFor } from "@hmziqrs/brand-core/i18n/routing";
import type { NavLink } from "$brand/components/nav-bar.svelte";
import { brandLocale } from "$brand/i18n.js";
import { brandkit_kit_changelog_latest_release } from "$paraglide/messages/brandkit_kit_changelog_latest_release.js";
import { baseLocale, locales } from "$paraglide/runtime.js";
import { latest } from "./release.js";
import site from "./site.js";

export function siteGo(docSlugs?: readonly string[]) {
  const docPages = docSlugs && Object.fromEntries(docSlugs.map((slug) => [slug, true]));
  return localizedHrefFor(
    brandLocale(),
    { locales, baseLocale, basePath: site.basePath, trailingSlash: site.trailingSlash },
    docPages,
  );
}

export function siteChrome(docSlugs?: readonly string[]) {
  const go = siteGo(docSlugs);
  const { nav, footer } = localizedChrome(site, go);
  const status = latest
    ? { label: `${brandkit_kit_changelog_latest_release()} ${latest.v}`, href: go("/changelog") }
    : undefined;
  return { go, nav: { ...nav, links: nav.links as NavLink[] }, footer: { ...footer, status } };
}
