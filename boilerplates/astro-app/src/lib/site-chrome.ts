import { docsForLocale } from "@hmziqrs/brand-core/docs-reference";
import { localizedChrome, localizedHrefFor } from "@hmziqrs/brand-core/i18n/routing";
import { brandkit_kit_changelog_latest_release } from "$paraglide/messages/brandkit_kit_changelog_latest_release.js";
import { baseLocale, getLocale, locales } from "$paraglide/runtime.js";
import site from "#src/site";
import { docsSite } from "./docs-site";
import { latest } from "./release";

type LocaleLocals = { locale?: string };

export async function siteGo(locals: LocaleLocals) {
  const locale = locals.locale ?? getLocale();
  const docs = docsForLocale(await docsSite(), locale);
  return localizedHrefFor(
    locale,
    { locales, baseLocale, basePath: site.basePath, trailingSlash: site.trailingSlash },
    docs.pages,
  );
}

export async function siteChrome(locals: LocaleLocals) {
  const go = await siteGo(locals);
  const { nav, footer } = localizedChrome(site, go);
  const status = latest
    ? { label: `${brandkit_kit_changelog_latest_release()} ${latest.v}`, href: go("/changelog") }
    : undefined;
  return { go, nav, footer: { ...footer, status } };
}
