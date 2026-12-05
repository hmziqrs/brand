# apps/site — brand.hmziq.rs, the brand's own site

## What it is

The brand's own site, built from the Astro kit (`packages/brand-astro`) on the hmziq preset. It shows the brand, teaches the recipe for building a kit of your own, and holds the rules file, the stack, the promo feed and the raw media behind the videos. The site config is `src/site.ts`, a `defineSite` module that the kit reads for the header, footer and head tags. The build is static, written to `dist/`.

## Run it

From the repo root:

```sh
bun dev
```

That runs `astro dev --port 4323` (`apps/site/package.json`), so the site is at http://localhost:4323.

## Routes

Each folder under `src/pages`:

- `index.astro` (`/`): the landing page. The headline, the count of pieces that run live in the Svelte Storybook, and links into the kit.
- `recipe/` (`/recipe/`): the steps taken with Claude to make the kit, in order, each with what to do.
- `rules/` (`/rules/`): the rules an agent reads first, with a link to the real `AGENTS.md`.
- `stack/` (`/stack/`): the tools used now, and the ones dropped.
- `promos/` (`/promos/`): the static promo engine. It shows the feed in `src/data/promos.json`, the embed snippet and the promo variants.
- `media/` (`/media/`): the raw motion files and the logo and link images. The `media/raw/` pages are kept out of the sitemap, and `media/raw/og/` renders the link images.
- `variant/` (`/variant/`): the exploration area: home, heroes, razor, pain, and one page per family site under `family/[id]`. It is kept out of the sitemap (`astro.config.ts`) and out of search (`public/robots.txt` has `Disallow: /variant/`). The family pages also carry `noindex`.
- `404.astro`: the not-found page.

## Data

- `src/data/promos.json`: hand-kept. Nothing generates it.
- `src/lib/sites.ts`: hand-kept. The live sites come from the hmziq preset's family list. `supernsh` and `rustslop` are typed in as planned sites.
- `src/site.ts`: the site config, on the hmziq preset.

## OG images

`bun run --filter brand-site render:og` runs `astro build`, then `scripts/render-og.ts`. The script serves `dist/`, opens each card page in Chromium through Playwright (`channel: "chrome"`), and writes `public/og.png` and `public/og/*.png` at 1200 by 630.

The blog's link cards and the `og-maker` tuning page are a different artifact. See the "OG images" paragraph in `docs/assets.md`.

## Deploy

`apps/site-deploy` builds this site and the kit Storybook, copies the site to its `dist` at `/` and the Storybook to `/storybook/`, then deploys the folder as a Cloudflare Worker for `brand.hmziq.rs` (`cloudflare.config.ts`). Run these from `apps/site-deploy`:

- `bun run deploy:check`: the dry run.
- `bun run deploy`: goes live.

Both run `assemble` first.

## Checks

- `bun run --filter brand-site typecheck`: `astro check` for this site.
- `bun run check:colors`, `bun run check:motion`, `bun run check:scale`: scan `apps/site/src`.
- `bun run check:labels`: scans `apps/site/src` (`scripts/check-labels.ts`). Labels are sentence case, `type.label` and `type.kicker` from `@hmziq/brand-core/recipes`, no mono or uppercase labels.
- The kit's built-page brand check runs on every build in warn mode (the `check` default in `astro.config.ts`). It prints findings and does not fail the build. The last build printed five `[above-h1]` findings: the wordmark above the h1 in `media/raw/og/{band,frame,list,rings,wall}/index.html` (the OG capture pages put it there by design). The caption above the h1 in `variant/heroes/` is gone.
