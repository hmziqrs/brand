import type { APIRoute } from "astro";
import { pageMarkdown, type TwinEntry } from "@hmziqrs/brand-core/twins";
import site from "#src/site";
import { baseLocale, moreLabel, siteTwins } from "#src/lib/site-index";

export const prerender = true;

export async function getStaticPaths() {
  return (await siteTwins()).map((twin) => ({
    params: { slug: twin.md.replace(/^\/+/, "").replace(/\.md$/, "") },
    props: { twin },
  }));
}

export const GET: APIRoute = ({ props }) => {
  const twin = props.twin as TwinEntry;
  return new Response(
    pageMarkdown({
      site: { ...site, baseLocale },
      entry: { ...twin.entry, path: twin.path },
      locale: twin.locale,
      moreLabel,
    }),
    {
      headers: { "content-type": "text/markdown; charset=utf-8" },
    },
  );
};
