import type { APIRoute } from "astro";
import { robotsText } from "@hmziqrs/brand-core/i18n/routing";
import site from "#src/site";

export const prerender = true;

export const GET: APIRoute = () =>
  new Response(
    robotsText({
      sitemapUrl: `${site.url.replace(/\/+$/, "")}/sitemap-index.xml`,
      disallow: ["/api/", "/kit/"],
      ai: "allow",
    }),
    {
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" },
    },
  );
