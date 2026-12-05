// The blog's link cards on the signed card (signed.ts): the 1200×675 cover and the 1200×630 og:image per post, and the
// card every other page gets. A post with a cover shows it sharp on the right, melting into a frosted copy under the
// title; anything without one gets the hero rings, seeded by its title. The samples prove the template; real cards
// render from each post's own title, date and cover.
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { hmziqSites as family } from "../../../packages/brand-core/src/presets/hmziq.ts"
import type { Ctx } from "./parts.ts"
import { settings, sizes } from "./settings.ts"
import { signedCard, type SignedCard } from "./signed.ts"

type RenderCtx = Ctx & { theme: { dark: Record<string, string> } }

const find = (id: string) => family.find((s) => s.id === id)!
const blog = find("blog")

/** The blog's corners: its wordmark set lowercase as on the site, signed by its author. */
export const blogSite: SignedCard["site"] = {
  name: blog.name.toLowerCase(),
  byline: `by ${find("hmziq").name}`,
  symbol: blog.symbol,
  host: new URL(blog.href).host,
}

// The kit's placeholder post cover (the astro-app boilerplate's), standing in for a post's own picture.
const sampleCover = () => ({
  data: readFileSync(join(import.meta.dirname, "../../../boilerplates/astro-app/public/covers/example.svg")),
  mime: "image/svg+xml",
})

export function render(ctx: RenderCtx): Record<string, Buffer> {
  const page = ctx.theme.dark
  const { title, date } = settings.samplePost
  const post = { site: blogSite, title, date }
  const { title: pageTitle, lede, path } = settings.samplePage
  return {
    [`blog/cover-sample-${sizes.cover.width}x${sizes.cover.height}.png`]: signedCard(ctx, page, { ...sizes.cover, ...post, cover: sampleCover() }),
    [`blog/og-sample-${sizes.blogOg.width}x${sizes.blogOg.height}.png`]: signedCard(ctx, page, { ...sizes.blogOg, ...post, cover: sampleCover() }),
    [`blog/og-sample-rings-${sizes.blogOg.width}x${sizes.blogOg.height}.png`]: signedCard(ctx, page, { ...sizes.blogOg, ...post, rings: title }),
    [`blog/og-sample-page-${sizes.blogOg.width}x${sizes.blogOg.height}.png`]: signedCard(ctx, page, {
      ...sizes.blogOg,
      site: blogSite,
      title: pageTitle,
      lede,
      path,
      rings: pageTitle,
    }),
  }
}
