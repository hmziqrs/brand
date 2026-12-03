# astro-app

The Astro starter for sites built with the kit. The theme from `@hmziq/brand-core`, the
brand kit through `#brand` and the `brand()` integration, a landing page built from the site blocks, the
content pages from [docs/content-blocks.md](../../docs/content-blocks.md),
and the `/kit` gallery that stands in for Storybook (which doesn't support
Astro components). Start new projects with `bun run new-project astro <folder> --local`.

## What's in it

- `src/site.ts`: the site config (`defineSite`): name, nav, call to action,
  footer columns, socials, author, topic colors, the share image and the icon
  pack. Every kit piece reads its defaults from it; props win.
- `astro.config.ts`: `brand({ site: "./src/site.ts", css: "all" })` adds
  Tailwind, core's Markdown plugins (the built-in highlighter off), the site
  config, the icon routes and the built-page check
  ([docs/integration.md](../../docs/integration.md)).
- `src/styles/app.css`: the two lines every site writes,
  `@import "tailwindcss";` and `@import "#brand/styles/index.css";`.
- `src/layouts/Site.astro`: the kit's `SiteLayout` (SiteHead with the theme
  runtime, NavBar with its theme toggle, the HeatFooter in the footer slot).
- `src/pages/index.astro`: the landing page, from the site blocks. Example
  content: replace every word before shipping.
- `src/pages/blog`, `docs`, `changelog`, `faq`, `privacy`, `terms`, `about`,
  `contact`, `404` and `components`: the content pages, from the
  content-page blocks. The posts and docs pages come from the content
  collections in `src/content/`, rendered through core's Markdown plugins
  (astro.config.ts, with the built-in highlighter off). All example content.
- `src/pages/kit/`: the gallery: one page per group, every piece in every
  state. Each section's id is the piece's anchor in `scripts/pieces.json`,
  which `bun run check:parity` reads.
- `src/pages/app/`: the app demo from [docs/app-blocks.md](../../docs/app-blocks.md):
  the signed-in side of Sightline, the same routes, data, `state` values and
  scripted failures the SvelteKit demo has. Forms post to Astro Actions
  (`src/actions/index.ts`), list state lives in the URL, `state=pending`
  renders as a `server:defer` island, and the roster and settings the demo
  edits sit in `src/lib/app/` (example data; a server restart resets them).
  Every page renders inside `src/components/app/app-document.astro`, the
  demo's own `<html>`/`<head>` (charset and SiteHead, which brings the title,
  icons and theme), because
  Astro Actions pages that call `Astro.getActionResult` get no synthesized
  head, and with it no styles.
- `src/components/app/`: the demo's scaffolding: the workspace shell, the
  auth frame, the demo state switch, the deferred island and the pages'
  shared content pieces. Demo code, not kit pieces.

## Inside this repo

The boilerplate uses the kit as a workspace package, so kit changes show up
right away: `package.json` maps `"#brand/*": "@hmziq/brand-astro/*"`.
`bun run new-project` points `#brand/*` at the folder the kit is installed
into instead; no import in here changes.

The app renders on demand with the `@astrojs/node` adapter (docs/kits.md),
so Astro Actions, URL params and server islands work in the starter.

## The icon pack is a placeholder

`icons/` holds a full icon pack for the placeholder name "Paperplane" (Pp):
favicon, ICO, apple-touch, Android and maskable icons and `site.webmanifest`.
The site config serves it with `icons: { dir: "./icons" }`, the integration
puts it at the site base, and `SiteHead` links it, so every icon resolves from
the start. `public/og.png` is the same name's placeholder share card
(1200x630), set as `og.image` in the site config; replace it with the real
site's card when the project gets its name. Render a pack for the project's
real name into `icons/` (docs/assets.md), or give the site a roster `id` and
drop `icons` to serve the roster's pack:

```sh
bun run render-assets --name "Paperplane" --symbol Pp --out icons
```

## Commands

| Command | Action |
| --- | --- |
| `bun run dev` | Starts the dev server at `localhost:4321` |
| `bun run build` | Build the production server to `./dist/` |
| `bun run preview` | Preview the build locally |
| `bun run typecheck` | `astro check` for the app and its pages |
