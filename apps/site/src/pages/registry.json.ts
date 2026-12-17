import type { APIRoute } from "astro";
import registry from "@hmziqrs/brand-roster/registry.json";

export const prerender = true;

export const GET: APIRoute = () =>
  new Response(`${JSON.stringify(registry, null, 2)}\n`, {
    headers: { "content-type": "application/json; charset=utf-8" },
  });
