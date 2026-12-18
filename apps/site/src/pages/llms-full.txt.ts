import type { APIRoute } from "astro";
import { llmsFull } from "@hmziqrs/brand-roster/docs";
import registry from "@hmziqrs/brand-roster/registry.json";
import { isBuiltDocsPage } from "../components/docs/catalog.ts";

export const prerender = true;

export const GET: APIRoute = () => {
  const pages = registry.pages.filter((page) => isBuiltDocsPage(page)).map((page) => page.md);
  const body = llmsFull(pages);
  const fullLength = pages.join("\n\n---\n\n").length + (pages.length > 0 ? 1 : 0);
  if (body.length < fullLength) {
    throw new Error(`llms-full.txt truncated ${fullLength} chars to ${body.length} chars (480000 cap).`);
  }
  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
};
