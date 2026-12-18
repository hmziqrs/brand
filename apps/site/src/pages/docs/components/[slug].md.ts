import type { APIRoute } from "astro";
import registry from "@hmziqrs/brand-roster/registry.json";
import { isBuiltDocsPage } from "../../../components/docs/catalog.ts";

export const prerender = true;

export function getStaticPaths() {
  return registry.pages
    .filter((page) => page.href.startsWith("/docs/components/") && isBuiltDocsPage(page))
    .map((page) => ({ params: { slug: page.slug }, props: { md: page.md } }));
}

export const GET: APIRoute = ({ props }) =>
  new Response(String(props.md), {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
