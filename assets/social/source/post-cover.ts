import { readFileSync } from "node:fs";
import { join } from "node:path";
import { hmziqSites as family } from "../../../packages/brand-core/src/presets/hmziq.ts";
import type { Ctx } from "./parts.ts";
import { settings, sizes } from "./settings.ts";
import { signedCard, type SignedCard } from "./signed.ts";

type RenderCtx = Ctx & { theme: { dark: Record<string, string> } };

const find = (id: string) => {
  const site = family.find((s) => s.id === id);
  if (!site) throw new Error(`Site ${id} is missing.`);
  return site;
};
const blog = find("blog");

export const blogSite: SignedCard["site"] = {
  name: blog.name.toLowerCase(),
  byline: `by ${find("hmziq").name}`,
  symbol: blog.symbol,
  host: new URL(blog.href).host,
};

const sampleCover = () => ({
  data: readFileSync(join(import.meta.dirname, "../../../boilerplates/astro-app/public/covers/example.svg")),
  mime: "image/svg+xml",
});

export function render(ctx: RenderCtx): Record<string, Buffer> {
  const page = ctx.theme.dark;
  const { title, date } = settings.samplePost;
  const post = { site: blogSite, title, date };
  const { title: pageTitle, lede, path } = settings.samplePage;
  return {
    [`blog/cover-sample-${sizes.cover.width}x${sizes.cover.height}.png`]: signedCard(ctx, page, {
      ...sizes.cover,
      ...post,
      cover: sampleCover(),
    }),
    [`blog/og-sample-${sizes.blogOg.width}x${sizes.blogOg.height}.png`]: signedCard(ctx, page, {
      ...sizes.blogOg,
      ...post,
      cover: sampleCover(),
    }),
    [`blog/og-sample-rings-${sizes.blogOg.width}x${sizes.blogOg.height}.png`]: signedCard(ctx, page, {
      ...sizes.blogOg,
      ...post,
      rings: title,
    }),
    [`blog/og-sample-page-${sizes.blogOg.width}x${sizes.blogOg.height}.png`]: signedCard(ctx, page, {
      ...sizes.blogOg,
      site: blogSite,
      title: pageTitle,
      lede,
      path,
      rings: pageTitle,
    }),
  };
}
