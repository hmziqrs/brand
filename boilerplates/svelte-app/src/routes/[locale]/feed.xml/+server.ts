import { error } from "@sveltejs/kit";
import { rssXml } from "#lib/site-index.js";
import { baseLocale, locales } from "#lib/paraglide/runtime.js";
import type { EntryGenerator, RequestHandler } from "./$types";

export const prerender = true;

const localized: readonly string[] = locales.filter((locale) => locale !== baseLocale);

export const entries: EntryGenerator = () => localized.map((locale) => ({ locale }));

export const GET: RequestHandler = async ({ params }) => {
  if (!localized.includes(params.locale)) error(404);
  return new Response(await rssXml(params.locale), {
    headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
};
