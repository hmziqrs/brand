import type { APIRoute } from "astro";
import { llmsFull } from "@hmziqrs/brand-roster/docs";
import registry from "@hmziqrs/brand-roster/registry.json";
import { isBuiltDocsPage } from "#src/components/docs/catalog.ts";

export const prerender = true;

const snippetsSection = /\n+## Snippets\n[\s\S]*?(?=\n+## |$)/;

const mdUrl = (href: string): string => (href === "/docs/" ? "/docs/index.md" : `${href.replace(/\/$/, "")}.md`);

const withoutSnippets = (page: { href: string; md: string }): string =>
  page.md.replace(snippetsSection, `\n\nFull snippets: ${mdUrl(page.href)}`);

export const GET: APIRoute = () => {
  const pages = registry.pages.filter((page) => isBuiltDocsPage(page)).map(withoutSnippets);
  const body = llmsFull(pages);
  const fullLength = pages.join("\n\n---\n\n").length + (pages.length > 0 ? 1 : 0);
  if (body.length < fullLength) {
    throw new Error(`llms-full.txt truncated ${fullLength} chars to ${body.length} chars (480000 cap).`);
  }
  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
};
