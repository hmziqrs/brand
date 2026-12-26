import type { APIRoute } from "astro";
import registry from "@hmziqrs/brand-roster/registry.json";

export const prerender = true;

export const GET: APIRoute = () => {
  const page = registry.pages.find((item) => item.slug === "social-images");
  return new Response(page?.md ?? "", {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
};
