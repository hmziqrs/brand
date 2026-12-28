import type { APIRoute } from "astro";
import { llmsSectionsFromIndex, llmsText, type LlmsSection } from "@hmziqrs/brand-core/llms";
import site from "#src/site";
import { baseLocale, siteIndex } from "#src/lib/site-index";

export const prerender = true;

export const GET: APIRoute = async () => {
  const entries = await siteIndex();
  const sections: LlmsSection[] = [...llmsSectionsFromIndex({ entries, baseLocale }, { locale: baseLocale })];
  const installSection: LlmsSection = { title: "Install", note: site.footer.command };
  const twinsAt = sections.findIndex((section) => section.title === "Markdown twins");
  if (twinsAt === -1) sections.push(installSection);
  else sections.splice(twinsAt, 0, installSection);
  return new Response(
    llmsText({
      name: site.name,
      description: site.description,
      url: site.url,
      trailingSlash: site.trailingSlash,
      sections,
    }),
    {
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" },
    },
  );
};
