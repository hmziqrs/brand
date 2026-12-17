import type { APIRoute } from "astro";
import { llmsIndex } from "@hmziqrs/brand-roster/docs";

export const prerender = true;

export const GET: APIRoute = () =>
  new Response(llmsIndex(), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
