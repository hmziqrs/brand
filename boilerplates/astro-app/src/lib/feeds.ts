import { atomFeed, feedItems, rssFeed, type FeedChannel } from "@hmziqrs/brand-core/feed";
import { localizedPath } from "@hmziqrs/brand-core/i18n/routing";
import type { SiteEntry } from "@hmziqrs/brand-core/site-index";
import site from "#src/site";
import { baseLocale, locales, siteIndex } from "./site-index";

function localizedEntries(entries: readonly SiteEntry[], locale: string): SiteEntry[] {
  return entries.map((entry) => ({
    ...entry,
    path: localizedPath(entry.path, locale, {
      locales: entry.locales,
      baseLocale,
      basePath: site.basePath,
      trailingSlash: site.trailingSlash,
    }),
  }));
}

function channelFor(locale: string, href: string): FeedChannel {
  const home = new URL(
    localizedPath("/", locale, { locales, baseLocale, basePath: site.basePath, trailingSlash: site.trailingSlash }),
    site.url,
  ).href;
  return {
    title: site.name,
    link: home,
    description: site.description,
    language: locale,
    locale,
    selfUrl: localizedPath(href, locale, {
      locales,
      baseLocale,
      basePath: site.basePath,
      trailingSlash: site.trailingSlash,
    }),
    author: site.author?.name,
  };
}

export async function rssFor(locale: string): Promise<string> {
  const entries = localizedEntries(await siteIndex(), locale);
  return rssFeed(channelFor(locale, "/feed.xml"), feedItems(entries, { locale, site }));
}

export async function atomFor(locale: string): Promise<string> {
  const entries = localizedEntries(await siteIndex(), locale);
  return atomFeed(channelFor(locale, "/feed.atom"), feedItems(entries, { locale, site }));
}
