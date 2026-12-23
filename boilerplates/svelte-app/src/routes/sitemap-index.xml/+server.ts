import { sitemapIndex } from "@hmziqrs/brand-core/i18n/routing";
import site from "#lib/site.js";
import type { RequestHandler } from "./$types";

export const prerender = true;

export const GET: RequestHandler = () =>
  new Response(sitemapIndex(site), {
    headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
