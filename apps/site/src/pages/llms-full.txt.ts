import type { APIRoute } from "astro";
import { llmsFull } from "@hmziqrs/brand-roster/docs";
import registry from "@hmziqrs/brand-roster/registry.json";

export const prerender = true;

export const GET: APIRoute = () =>
  new Response(llmsFull(registry.pages.map((page) => page.md)), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
