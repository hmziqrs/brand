import { brandLocale } from "$brand/i18n.js";
import { brandSite } from "$brand/site.js";
import { baseLocale, locales } from "$paraglide/runtime.js";
import { localizedPath, type LocaleRouting } from "@hmziqrs/brand-core/i18n/routing";

export function localizeHref(path: string, locale: string = brandLocale()): string {
  const { basePath, trailingSlash } = brandSite();
  return localizedPath(path, locale, { locales, baseLocale, basePath, trailingSlash });
}

export type LocalizedLinkOptions = {
  current?: string;
  routing?: LocaleRouting;
};

export function localizedLink(
  path: string,
  locale: string,
  { current = brandLocale(), routing }: LocalizedLinkOptions = {},
): { href: string; "data-sveltekit-reload"?: "" } {
  const href = routing
    ? localizedPath(path, locale, { trailingSlash: brandSite().trailingSlash, ...routing })
    : localizeHref(path, locale);
  return locale === current ? { href } : { href, "data-sveltekit-reload": "" };
}
