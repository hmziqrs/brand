import type { APIRoute } from "astro";
import llmsTxt from "#src/data/llms.txt?raw";

export const prerender = true;

export const GET: APIRoute = () =>
  new Response(llmsTxt, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
