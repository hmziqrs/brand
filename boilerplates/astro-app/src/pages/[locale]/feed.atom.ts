import type { APIRoute } from "astro";
import { atomFor } from "#src/lib/feeds";
import { localePaths } from "#src/lib/locale-paths";

export const prerender = true;

export const getStaticPaths = () => localePaths(() => [{}]);

export const GET: APIRoute<Record<string, never>, { locale: string }> = async ({ params }) =>
  new Response(await atomFor(params.locale), { headers: { "content-type": "application/atom+xml; charset=utf-8" } });
