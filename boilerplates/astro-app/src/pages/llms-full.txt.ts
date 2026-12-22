import type { APIRoute } from "astro";
import { llmsFullText } from "@hmziqrs/brand-core/llms";
import site from "#src/site";
import { baseLocale, siteIndex } from "#src/lib/site-index";

export const prerender = true;

export const GET: APIRoute = async () => {
  const entries = await siteIndex();
  return new Response(llmsFullText({ name: site.name, url: site.url }, entries, { locale: baseLocale }), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
};
