import type { APIRoute } from "astro";
import { rssFor } from "../../lib/feeds";
import { localePaths } from "../../lib/locale-paths";

export const prerender = true;

export const getStaticPaths = () => localePaths(() => [{}]);

export const GET: APIRoute<Record<string, never>, { locale: string }> = async ({ params }) =>
  new Response(await rssFor(params.locale), { headers: { "content-type": "application/rss+xml; charset=utf-8" } });
