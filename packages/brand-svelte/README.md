<p align="center">
  <a href="https://brand.hmziq.rs">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/hmziqrs/brand/master/assets/logos/exports/hmziq/lockup.svg" />
      <img src="https://raw.githubusercontent.com/hmziqrs/brand/master/assets/logos/exports/hmziq/lockup-light.svg" alt="hmziq" height="48" />
    </picture>
  </a>
</p>

<h1 align="center">@hmziqrs/brand-svelte</h1>

<p align="center">
  <a href="https://www.npmjs.com/package/@hmziqrs/brand-svelte"><img src="https://img.shields.io/npm/v/@hmziqrs/brand-svelte?label=npm&color=cb3837" alt="npm version" /></a>
  <a href="https://bun.sh"><img src="https://img.shields.io/badge/Bun-1.5-f472b6?logo=bun&logoColor=white" alt="Bun 1.5" /></a>
  <a href="https://svelte.dev"><img src="https://img.shields.io/badge/Svelte-5-ff3e00?logo=svelte&logoColor=white" alt="Svelte 5" /></a>
  <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind_CSS-4.1%2B-06b6d4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4.1 or newer" /></a>
  <a href="https://github.com/hmziqrs/brand/blob/master/LICENSE"><img src="https://img.shields.io/badge/license-free_for_personal_use-blue" alt="License: free for personal use" /></a>
</p>

<p align="center">
  <a href="https://brand.hmziq.rs"><b>Website</b></a> ·
  <a href="https://brand.hmziq.rs/docs/"><b>Docs</b></a> ·
  <a href="https://github.com/hmziqrs/brand"><b>GitHub</b></a> ·
  <a href="https://github.com/hmziqrs/brand/blob/master/CHANGELOG.md"><b>Changelog</b></a>
</p>

The hmziq brand kit for SvelteKit, built on [shadcn-svelte](https://shadcn-svelte.com).

Find components, props, and demos with `bunx hmziq-brand find "<need>" --compact` and `bunx hmziq-brand show <Name> --props`, or browse the docs site.

## Install and stylesheet

```sh
bun add @hmziqrs/brand-svelte @hmziqrs/brand-core
```

Install Tailwind CSS v4 (peer dependency), then import in this order so Tailwind `@theme inline` utilities pick up core tokens:

```css
@import "tailwindcss";
@import "tw-animate-css";
@import "@hmziqrs/brand-core/theme.css";
@import "@hmziqrs/brand-svelte/styles/sources.css";
```

`sources.css` makes Tailwind scan every kit file. For a smaller stylesheet, let `brandI18n()` write `src/brand-sources.css` with only the pieces your site imports, and replace the last line with:

```css
@import "@hmziqrs/brand-core/sources.css";
@import "@hmziqrs/brand-svelte/styles/variants.css";
@import "./brand-sources.css";
```

Import pieces directly by subpath, for example `import { Button } from "@hmziqrs/brand-svelte/ui/button";`.

Install `@fontsource-variable/onest`, `@fontsource-variable/jetbrains-mono`, and `@fontsource-variable/noto-sans-arabic` directly in your app as needed (`@hmziqrs/brand-svelte` only bundles `@fontsource/doto`).

In `vite.config.ts`, register `brandI18n({ sources: false })` when `src/app.css` imports `@hmziqrs/brand-svelte/styles/sources.css` (or `brandI18n()` with `brand-sources.css`), `brandLucide({ packages: ["@lucide/svelte"] })`, and `brandTextures()` from `@hmziqrs/brand-core/vite`, put custom aliases in Vite's top-level `resolve.alias`, exclude `"simple-icons"` from `optimizeDeps` if installed, keep `.woff`/`.woff2` out of `build.assetsInlineLimit`, and list `bits-ui`, `svelte-sonner`, and `@hmziqrs/brand-core` in `ssr.noExternal`.

`@sveltejs/package@4` publishes `dist/src` and `dist/types` (with `.d.svelte.ts` declarations), excluding `templates/`, `tweakers/`, and test files. `package.json` exports `./site`, `./i18n`, `./i18n/*`, `./pages`, `./brand-utils`, `./components/*.svelte`, `./components/*.js`, `./blocks/*.svelte`, `./blocks/*.js`, `./ui/*`, `./ui/*.svelte`, `./styles/kit.css`, `./styles/sources.css`, and `./styles/variants.css`.

## Layout

```text
src/lib/
├── site.ts                 site config defaults (props override)
├── i18n.ts · i18n/         locale helpers, handle, reroute, href
├── pages.ts                shared page helpers
├── direction.svelte.ts     RTL/LTR direction state
├── brand-utils.ts          cn(), styleText(), shared prop helpers
├── ui/                     shadcn-svelte stock, with the brand's changes
├── components/             brand pieces (including donate/)
├── blocks/
│   ├── site/               site blocks, SiteHead, SiteLayout
│   ├── sections/           heroes, feature sections, footers
│   ├── content/            blog, changelog, docs, and page blocks
│   ├── app/                app blocks and state.svelte.ts
│   ├── saas/               app window and person blocks
│   └── showcase/           showcase block and trend chart
├── templates/              full-page templates (excluded from published dist/)
├── tweakers/               tweaker panels and saved.ts (excluded from published dist/)
├── hooks/                  is-mobile.svelte.ts
└── styles/                 kit.css, sources.css, variants.css
```

## Conventions

- Internal imports use `$brand` inside this repo (`packages/brand-svelte/src/lib`) or `src/lib/brand` when copied into an app. Colors come only from `@hmziqrs/brand-core/theme.css`; never leave shadcn-svelte color variables in `kit.css`.
- `sources.css` includes `@source "../";`, `@hmziqrs/brand-core/sources.css`, and `variants.css`.
- Framework-free logic (tones, rings, logo recipe, scroll spy, code theme, motion, scenes, shaders) lives in `@hmziqrs/brand-core`.
- Svelte 5 only: runes, snippets, callback props. Convert style objects with `styleText()` at the DOM edge.
- No `$app/*` imports: the host app owns routing so blocks stay previewable in demos.
- Keep nothing between `<pre>` and `<code>` (whitespace renders inside `<pre>`).
- Each roster piece's `docs` anchor maps to a demo under `apps/site/src/demos/` (`bun run check:parity`).

## shadcn-svelte stock policy

`shadcn-svelte add` reinstalls dependencies (including `button`) and overwrites brand edits. Re-apply these changes and run `bun run check:motion` after every `add`:

1. Remove `active:not-aria-[haspopup]:translate-y-px` from `ui/button/button.svelte` (no movement on press).
2. Add `data-variant={variant}` next to `data-slot="button"` so outline buttons stay unfilled.
3. Add the `lucide` class on every rendered Lucide icon (`@lucide/svelte` only adds `lucide-icon`).
4. Add `motion-reduce:animate-none` beside `animate-pulse` and `animate-spin` (`ui/skeleton`, `ui/sonner`).

`ui/` is exempt from `bun run check:colors`, not from `bun run check:motion`. `svelte-sonner`, `mode-watcher`, and `bits-ui` ship `.svelte` files and belong in `ssr.noExternal`.

## Shaders

Use `rendering="image"` for static decoration (cacheable poster, no GPU device) or `rendering="live"` with optional `animated` playback. Both need a height or aspect ratio. Use `loading="eager" fetchpriority="high"` for key hero visuals; leave below-the-fold images lazy with `sizes`.

```svelte
<script lang="ts">
  import ShaderMaterial from "@hmziqrs/brand-svelte/components/shader-material.svelte";
</script>

<ShaderMaterial rendering="image" preset="oxide-bloom" class="aspect-[8/5] w-full" />
<ShaderMaterial rendering="live" preset="liquid-ink" animated class="aspect-[8/5] w-full" />
```

Pass `recipe={document.recipe}`, `time`, `output` (0 surface, 1 height, 2 normal, 3 pigment), and custom `poster`/`posterSrcset` when exporting edited recipes. `transparent`, `opacity`, and `blend` affect CSS compositing only, not PNG alpha. Events: `onstatus`, `ontime`, and `bind:exportPng`.

Core shader modules: `@hmziqrs/brand-core/shaders/catalog`, `/shaders/materials`, `/shaders/posters` (lazy), `/shaders/posters-lazy`, `/shaders/renderer`, `/shaders/mount`, and `/shaders/source`. Install `@hmziqrs/brand-textures` for the WebP textures and eager poster map.

## Registry and checks

- `registry.json` is generated by `bun run registry:generate` (never hand-edit); `bun run registry:build` writes the Pages layout (`r/svelte/`, `r/astro/`, `theme.css`).
- `bun run check` (inside this package) runs `svelte-check` with `--fail-on-warnings` (using `tsrs` and `@sveltejs/ts-content-mapper`).
- `bun run test` (inside this package) runs `bun test --timeout 30000 --environment=happy-dom --preload ./test/preload.ts --conditions=browser --conditions=svelte src/lib` (`preload.ts` cleans `document.body` and portals between tests).
- `bun run check:parity` (repo root) checks roster, demos, and registries; `bun run compare <piece>` captures light/dark screenshots at 360px and 1280px into `compare/`.
