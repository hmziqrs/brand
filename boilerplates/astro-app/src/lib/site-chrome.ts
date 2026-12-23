import { docsForLocale } from "@hmziqrs/brand-core/docs-reference";
import { localizedChrome, localizedHrefFor } from "@hmziqrs/brand-core/i18n/routing";
import { brandkit_kit_changelog_latest_release } from "$paraglide/messages/brandkit_kit_changelog_latest_release.js";
import { brandkit_pages_nav_about } from "$paraglide/messages/brandkit_pages_nav_about.js";
import { brandkit_pages_nav_blog } from "$paraglide/messages/brandkit_pages_nav_blog.js";
import { brandkit_pages_nav_changelog } from "$paraglide/messages/brandkit_pages_nav_changelog.js";
import { brandkit_pages_nav_contact } from "$paraglide/messages/brandkit_pages_nav_contact.js";
import { brandkit_pages_nav_docs } from "$paraglide/messages/brandkit_pages_nav_docs.js";
import { brandkit_pages_nav_faq } from "$paraglide/messages/brandkit_pages_nav_faq.js";
import { brandkit_pages_nav_get_started } from "$paraglide/messages/brandkit_pages_nav_get_started.js";
import { brandkit_pages_nav_new } from "$paraglide/messages/brandkit_pages_nav_new.js";
import { brandkit_pages_nav_pricing } from "$paraglide/messages/brandkit_pages_nav_pricing.js";
import { brandkit_pages_nav_privacy } from "$paraglide/messages/brandkit_pages_nav_privacy.js";
import { brandkit_pages_nav_terms } from "$paraglide/messages/brandkit_pages_nav_terms.js";
import { baseLocale, getLocale, locales } from "$paraglide/runtime.js";
import site from "#src/site";
import { docsSite } from "./docs-site";
import { latest } from "./release";

type LocaleLocals = { locale?: string };

const labelMap = (): Record<string, () => string> => ({
  About: brandkit_pages_nav_about,
  Blog: brandkit_pages_nav_blog,
  Changelog: brandkit_pages_nav_changelog,
  Contact: brandkit_pages_nav_contact,
  Docs: brandkit_pages_nav_docs,
  FAQ: brandkit_pages_nav_faq,
  "Get started": brandkit_pages_nav_get_started,
  New: brandkit_pages_nav_new,
  Pricing: brandkit_pages_nav_pricing,
  Privacy: brandkit_pages_nav_privacy,
  Terms: brandkit_pages_nav_terms,
});

function translateLabel(label: string, labels: Record<string, () => string>): string {
  return labels[label]?.() ?? label;
}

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
  const labels = labelMap();
  const localizedNav = {
    ...nav,
    links: nav.links.map((link) => ({ ...link, label: translateLabel(link.label, labels) })),
    cta: nav.cta ? { ...nav.cta, label: translateLabel(nav.cta.label, labels) } : undefined,
  };
  const localizedColumns = footer.columns.map((column) => ({
    ...column,
    title: translateLabel(column.title, labels),
    links: column.links.map((link) => ({
      ...link,
      label: translateLabel(link.label, labels),
      tag: typeof link.tag === "string" ? translateLabel(link.tag, labels) : link.tag,
    })),
  }));
  const status = latest
    ? { label: `${brandkit_kit_changelog_latest_release()} ${latest.v}`, href: go("/changelog") }
    : undefined;
  return { go, nav: localizedNav, footer: { ...footer, columns: localizedColumns, status } };
}
