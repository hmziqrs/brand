import type { APIRoute } from "astro";
import { sitemapIndex } from "@hmziqrs/brand-core/i18n/routing";
import site from "#src/site";

export const prerender = true;

export const GET: APIRoute = () =>
  new Response(sitemapIndex(site), {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": "public, max-age=0, must-revalidate",
    },
  });
