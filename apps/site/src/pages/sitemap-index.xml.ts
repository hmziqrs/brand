import { sitemapIndex } from "@hmziqrs/brand-core/i18n/routing";
import type { APIRoute } from "astro";
import site from "../site.ts";

export const GET: APIRoute = () =>
  new Response(sitemapIndex(site), {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
