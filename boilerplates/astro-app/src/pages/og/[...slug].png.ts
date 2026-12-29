import type { APIRoute } from "astro";
import { localizedEntryPath, type SiteEntry } from "@hmziqrs/brand-core/site-index";
import { ogPng } from "#src/lib/og";
import { baseLocale, ogEntries } from "#src/lib/site-index";

export const prerender = true;

export async function getStaticPaths() {
  const entries = await ogEntries();
  const paths: { params: { slug: string }; props: { entry: SiteEntry } }[] = [];
  for (const entry of entries) {
    for (const locale of entry.locales) {
      const path = localizedEntryPath(entry, locale, baseLocale);
      const slug = path.replace(/^\/+/, "").replace(/\/+$/, "");
      if (slug) paths.push({ params: { slug }, props: { entry } });
    }
  }
  return paths;
}

export const GET: APIRoute = (context) => {
  const entry = (context.props as { entry?: SiteEntry }).entry ?? null;
  return new Response(new Uint8Array(ogPng(entry)), { headers: { "content-type": "image/png" } });
};
