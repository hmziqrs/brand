import type { APIRoute } from "astro";
import { atomFor } from "#src/lib/feeds";

export const prerender = true;

export const GET: APIRoute = async () =>
  new Response(await atomFor("ar"), { headers: { "content-type": "application/atom+xml; charset=utf-8" } });
