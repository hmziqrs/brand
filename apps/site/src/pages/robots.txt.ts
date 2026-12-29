import { robotsText } from "@hmziqrs/brand-core/i18n/routing";
import type { APIRoute } from "astro";
import site from "#src/site.ts";

export const GET: APIRoute = () =>
  new Response(
    robotsText({
      disallow: ["/media/raw/", "/tokens/", "/blocks/*/*/frame/"],
      ai: "allow",
      sitemapUrl: `${site.url.replace(/\/+$/, "")}/sitemap-index.xml`,
    }),
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
