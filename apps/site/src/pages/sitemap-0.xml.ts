import { localizedSitemap } from "@hmziqrs/brand-core/i18n/routing";
import { docsPages } from "@hmziqrs/brand-roster/docs";
import type { APIRoute } from "astro";
import { CATEGORIES } from "#src/components/blocks/catalog.ts";
import { isBuiltDocsPage } from "#src/components/docs/catalog.ts";
import site from "#src/site.ts";

const staticPaths = [
  "/",
  "/blocks/",
  "/changelog/",
  "/media/",
  "/privacy/",
  "/promos/",
  "/recipe/",
  "/rules/",
  "/stack/",
  "/terms/",
];
const docsPaths = docsPages()
  .filter((page) => isBuiltDocsPage(page))
  .map((page) => page.href);
const blockPaths = CATEGORIES.flatMap((category) => [
  `/blocks/${category.slug}/`,
  ...category.entries.flatMap((entry) => (entry.href ? [entry.href] : [])),
]);
const paths = [...new Set([...staticPaths, ...docsPaths, ...blockPaths])];

export const GET: APIRoute = () =>
  new Response(
    localizedSitemap(
      paths.map((path) => ({ path })),
      ["en"],
      { url: site.url, baseLocale: "en", basePath: site.basePath },
    ),
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
