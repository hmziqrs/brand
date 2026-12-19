import type { APIRoute } from "astro";
import registry from "@hmziqrs/brand-roster/registry.json";

export const prerender = true;

const compact = {
  ...registry,
  pages: registry.pages.map(({ slug, title, href, importLine }) => ({ slug, title, href, importLine })),
};

export const GET: APIRoute = () =>
  new Response(`${JSON.stringify(compact)}\n`, {
    headers: { "content-type": "application/json; charset=utf-8" },
  });
