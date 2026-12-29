import { localizedSitemap } from "@hmziqrs/brand-core/i18n/routing";
import { docsPages } from "@hmziqrs/brand-roster/docs";
import type { APIRoute } from "astro";
import { locales } from "$paraglide/runtime.js";
import { CATEGORIES } from "#src/components/blocks/catalog.ts";
import { isBuiltDocsPage } from "#src/components/docs/catalog.ts";
import { LOCALIZED_SITE_PATHS } from "#src/lib/locale-paths.ts";
import { tools } from "#src/lib/tools.ts";
import site from "#src/site.ts";

const staticPaths = ["/blocks/", "/tools/"];
const docsPaths = docsPages()
  .filter((page) => isBuiltDocsPage(page))
  .map((page) => page.href);
const blockPaths = CATEGORIES.flatMap((category) => [
  `/blocks/${category.slug}/`,
  ...category.entries.flatMap((entry) => (entry.href ? [entry.href] : [])),
]);
const toolPaths = tools.map((tool) => `/tools/${tool.slug}/`);
const docsPathSet = new Set(docsPaths);
const englishOnlyPaths = [...new Set([...staticPaths, ...blockPaths, ...toolPaths])];
const localizedPaths = [...new Set([...LOCALIZED_SITE_PATHS, ...docsPaths])];

export const GET: APIRoute = () => {
  const entries = [
    ...localizedPaths.map((path) => (docsPathSet.has(path) ? { path, mdTwin: ["en"] as const } : { path })),
    ...englishOnlyPaths.map((path) => ({ path, locales: ["en"] as const })),
  ];
  const xml = localizedSitemap(entries, locales, {
    url: site.url,
    baseLocale: "en",
    basePath: site.basePath,
    trailingSlash: site.trailingSlash,
  });
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
