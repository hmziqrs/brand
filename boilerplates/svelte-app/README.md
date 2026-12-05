# svelte-app

The SvelteKit starter for sites built with the kit: the theme, the brand kit through
`$brand`, a landing page built from the site blocks, and a 404 page. Start a
new project from it with `bun run new-project svelte <folder>` (repo root).

## What's in it

- `src/app.css` — the main stylesheet from BRAND.md section 2: Tailwind,
  tw-animate, shadcn-svelte's CSS, the Onest and JetBrains Mono Fontsource
  packages, core's `theme.css`, the kit stylesheet, and an `@source` for core.
  The framework CSS loads **before** the theme, or Tailwind's `@theme inline`
  utilities don't pick the tokens up.
- `vite.config.ts` — the `$brand` alias. Inside this repo it points at
  `packages/brand-svelte/src/lib`, so kit changes show up right away.
  `bun run new-project` repoints it at the folder the kit is installed into;
  no import in the app changes.
- `src/app.html` — dark by default, with the remembered light choice applied
  before first paint so the wrong theme never flashes.
- `src/lib/theme-toggle.svelte` — the light / dark switch (colors only,
  nothing moves).
- `src/routes/(site)/+page.svelte` — the landing page, built from the site blocks.
  Every word on it is example copy: replace it with the project's own.
- `src/routes/+error.svelte` — the 404 and the other errors, through the kit's
  not-found block (`$brand/blocks/content/not-found-page.svelte`).
- `src/routes/+layout.svelte` — the root layout: `app.css` and the `Toaster`.
- `src/routes/(site)/+layout.svelte` — wraps the site pages in `src/lib/site-frame.svelte`,
  which mounts the kit's `NavBar` (with `ThemeToggle`) and `HeatFooter`, fed from `src/lib/example.ts`.
- `SiteHead` is not in a layout. Each page renders its own with `site="svelte-app"`, for example
  `(site)/+page.svelte`, and the id is looked up in the site config's `family.sites`. new-project
  rewrites `svelte-app` to the project's name in `src/`. Replace the copy when the project gets its name.

## The icon pack is a placeholder

`static/` ships a full icon pack for the placeholder name "Paperplane" (Pp):
favicon, PNGs, ICO, apple-touch, Android and maskable icons and
`site.webmanifest`, so every link `SiteHead` renders resolves from the start.
`static/og.png` is the same name's placeholder OG card (1200×630, drawn with
the social-card sources in `assets/social/source/`), because `SiteHead`
defaults `og:image` to `/og.png`; replace it with the real site's card from
`assets/social/exports/sites/<id>/` when the project gets its name.
Render a pack for the project's real name and replace it (docs/assets.md):

```sh
bun run render-assets --name "Paperplane" --symbol Pp --out <folder>
```

## The pages

- `src/routes/(site)/`: the landing page, `about`, `blog`, `changelog`, `contact`, `docs`,
  `faq`, `pricing`, `privacy` and `terms`, all example copy. The blog and docs read Markdown
  from `src/content/posts/` and `src/content/docs/`, through `src/lib/content.ts`.
- `src/routes/live/`: the live Bento components at `/live`, `/live/product`, `/live/studio`
  and `/live/workspace`. `--static` removes them.
- `src/routes/kit/visual/[name]/`: the page `bun run check:visual` loads for each piece on the
  svelte-app server (port 5173). `new-project` drops it from every copy.
- `src/routes/app/`: the demo admin app at `/app`, below. `--static` removes it.

## The app demo (`/app`)

The demo admin app from app-blocks.md: the signed-in side of Sightline in the
workspace "Paperplane", built from the app blocks as their phases land. The
skeleton is there now — the route groups, the demo state switch in the top
bar and the Toaster in the root layout — with placeholder pages until each
phase fills its own:

- `src/routes/app/(auth)/` — sign-in, sign-up, forgot and reset password,
  verify email. No shell.
- `src/routes/app/(workspace)/` — everything else, behind the workspace
  layout that will hold `AppShell`. `/app` redirects to `/app/overview`.
- `src/lib/demo-state.svelte.ts` and `demo-state-switch.svelte` — the demo's
  own URL reading (`state=normal|pending|empty|error|denied|offline|limit`).
  Demo scaffolding, not a kit piece: kit blocks never read the URL.
- Example data and list-state helpers come from `@hmziq/brand-core`
  (`app/demo-data`, `app/nav`, `app/list-params`), the same package
  `astro-app` reads, so the two demos stay comparable.
- `src/lib/app/roster.svelte.ts`: the workspace members the demo reads and edits, kept in sessionStorage.

The demo is part of the app-blocks contract (`APP-BLOCKS.md` at the repo
root); new projects can delete `src/routes/app/`, `src/lib/app/` and `src/lib/demo-state*`
unless they want the same admin screens.

## Commands

```sh
bun install
bun run dev       # http://localhost:5173
bun run build
bun run check     # svelte-check
```
