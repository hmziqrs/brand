import type { APIRoute } from "astro";
import { llmsIndex } from "@hmziqrs/brand-roster/docs";
import { isBuiltDocsPage } from "../components/docs/catalog.ts";

export const prerender = true;

export const GET: APIRoute = () =>
  new Response(llmsIndex(isBuiltDocsPage), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
