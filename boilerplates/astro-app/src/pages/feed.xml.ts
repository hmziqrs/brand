import type { APIRoute } from "astro";
import { rssFor } from "#src/lib/feeds";
import { baseLocale } from "#src/lib/site-index";

export const prerender = true;

export const GET: APIRoute = async (context) => {
  const locale = (context.locals as { locale?: string }).locale ?? baseLocale;
  return new Response(await rssFor(locale), {
    headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
};
