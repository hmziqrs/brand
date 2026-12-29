<p align="center">
  <a href="https://brand.hmziq.rs">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/hmziqrs/brand/master/assets/logos/exports/hmziq/lockup.svg" />
      <img src="https://raw.githubusercontent.com/hmziqrs/brand/master/assets/logos/exports/hmziq/lockup-light.svg" alt="hmziq" height="48" />
    </picture>
  </a>
</p>

<h1 align="center">@hmziqrs/brand-astro</h1>

<p align="center">
  <a href="https://www.npmjs.com/package/@hmziqrs/brand-astro"><img src="https://img.shields.io/npm/v/@hmziqrs/brand-astro?label=npm&color=cb3837" alt="npm version" /></a>
  <a href="https://bun.sh"><img src="https://img.shields.io/badge/Bun-1.5-f472b6?logo=bun&logoColor=white" alt="Bun 1.5" /></a>
  <a href="https://astro.build"><img src="https://img.shields.io/badge/Astro-7-bc52ee?logo=astro&logoColor=white" alt="Astro 7" /></a>
  <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind_CSS-4.1%2B-06b6d4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4.1 or newer" /></a>
  <a href="https://github.com/hmziqrs/brand/blob/master/LICENSE"><img src="https://img.shields.io/badge/license-free_for_personal_use-blue" alt="License: free for personal use" /></a>
</p>

<p align="center">
  <a href="https://brand.hmziq.rs"><b>Website</b></a> ·
  <a href="https://brand.hmziq.rs/docs/"><b>Docs</b></a> ·
  <a href="https://github.com/hmziqrs/brand"><b>GitHub</b></a> ·
  <a href="https://github.com/hmziqrs/brand/blob/master/CHANGELOG.md"><b>Changelog</b></a>
</p>

The hmziq brand kit for Astro, built on Starwind UI with brand changes. Covers brand, site, and content pieces; app UI lives in `@hmziqrs/brand-svelte`.

Discover pieces and props with `bunx hmziq-brand find "<need>" --compact` and `bunx hmziq-brand show <Name> --props`, or browse the docs site.

## Modes

- **Package mode:** depend on `@hmziqrs/brand-astro`, map `"#brand/*": "@hmziqrs/brand-astro/*"` in `package.json` `imports`, and register `brand({ site: "./src/site.ts" })` from `@hmziqrs/brand-astro/integration`. `brand()` automatically wires per-file Tailwind `sources.css`, Lucide icon import rewriting for both `@lucide/astro` and `@lucide/svelte` (`brandLucide`), shader texture serving/copying, Pagefind indexing (`search: true`), and built-HTML brand checks.
- **Copy mode:** copy `/r/astro/` into `src/components/brand` and map `#brand/*` there. The shadcn CLI installs `registry:file` items verbatim in `.astro` files; `scripts/codemods/brand-imports.ts` restores `#brand/<path>.<ext>` in `.ts` files. (Starwind's CLI `--registry` rejects shadcn-shaped items.)

## Layout and exports

```text
packages/brand-astro/
├── integration/            brand() Astro integration (dist/integration/)
├── src/
│   ├── starwind/           Starwind stock with brand changes
│   ├── components/         brand pieces
│   ├── blocks/site/        site blocks, Section, SitePage, SiteLayout, SiteHead
│   ├── blocks/sections/    heroes, footers, feature sections
│   ├── blocks/content/     blog, changelog, docs, utility pages
│   ├── blocks/showcase/    showcase block
│   ├── i18n/               locale middleware
│   ├── styles/             index.css, base.css, fonts.css, kit.css, sources.css
│   └── pages.ts · paths.ts · site.ts · types.ts · brand-utils.ts
├── starwind.config.json    upstream Starwind version per folder
├── exports.snapshot.txt    import surface guarded by bun run check:exports
└── package.json
```

`package.json` exports `./integration`, `./package.json`, and `./*` (mirrored from `src/`). Internal imports use `#brand/<path>` with extensions and `@hmziqrs/brand-core/<module>`. Import pieces by subpath, not a barrel, so Tailwind scans only what is used.

## Stylesheet setup

```css
@import "tailwindcss";
@import "#brand/styles/index.css";
```

`index.css` imports `@hmziqrs/brand-core/theme.css` and `base.css`, which loads `tw-animate-css`, `fonts.css`, `kit.css`, and `sources.css`. With `brand()`, `sources.css` lists only imported files (`@source` per file) and `fonts: false` empties `fonts.css`. Without it, `sources.css` scans all of the kit and imports `@hmziqrs/brand-core/sources.css`.

Colors come only from `@hmziqrs/brand-core/theme.css`. `kit.css` drops Starwind's palette, `@custom-variant dark`, and `--radius-*` (keeping `--radius-xs`) so core's dark-band and corner rules win, and maps `--error`, `--outline`, and siblings to core tokens.

## Layers

| Layer            | Pieces                                                                 | Rule                                                                                |
| ---------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Tokens and logic | `@hmziqrs/brand-core`                                                  | Class recipes, data, and pure helpers; never renders.                               |
| Primitives       | small `components/` and `blocks/site/`                                 | Spread rest and set `data-slot`; no `h1`/`h2`, `Container`, or site config reads.\* |
| Pieces           | `components/`, `blocks/content/`                                       | May read site config defaults and render `h3`/`as`; no `Container`, `h1`, or width. |
| Sections         | `Section`, `SectionHead`, heroes, `PageIntro`, `NavBar`, footers, etc. | Own one `Container`; render `h2` (`h1` on title sections); nothing before heading.  |
| Templates        | `SitePage`, `PostArticle`, `LegalDocument`, `NotFoundPage`, etc.       | Compose sections with one title section first; no direct `Container`.               |
| Shell            | `SiteLayout`                                                           | Document shell, head, `NavBar`, `main`, footer, dev check; sets no type.            |

\*`ThemedImage` reads site config for `site.link`.

## Conventions

- Root sets `data-slot`, merges `class` last via `cn()`, and spreads remaining props (`Root<Tag, Props>` from `#brand/types.ts`).
- Prop names: `lede`, `summary`, `description` (`SiteHead` only), `tagline` (site config only), `width` (`"narrow" | "wide"`), `as`, `picture`, `variant`, `layout`.
- Images use `Picture` (`{ src, alt, width?, height?, lineArt? }`); tones use `site.topicTone(topic)`; renamed props keep deprecated aliases one release.
- Rich slots map Svelte snippets to named Astro slots (e.g., `actions`, `note`, `demo-1`, `head`). `style` accepts a string or object (`styleText`).
- Interactive pieces bind via `mountEach` and `onPage` (`@hmziqrs/brand-core/page`), ship zero islands, and emit bubbling CustomEvents (`brand:tab-strip-change`, `topic-change`, `brand:docs-search`, `catalog-pick`, `picture-filter`). Filter/tab panels render ahead of time and toggle in place.
- `Scene` dynamically imports `three` (optional peer; apps using `Scene` install it).
- `SiteLayout` renders the full document (`<html>`, `SiteHead`, `NavBar`, `<main>`, `SiteFooter`) from site config with optional overrides.

## Starwind stock policy

`starwind.config.json` pins upstream versions. Run `bunx starwind@latest update <component> --diff` or `bunx starwind@latest add <name> -y --package-manager bun`, then `bun run check:colors` and `bun run check:motion`. Re-apply after merges:

1. No movement on press (`check:motion`).
2. `data-variant={variant}` on button and link branches of `Button.astro`.
3. Default button is `primary` (`bg-primary`, `h-8`/`h-9`/`h-10`, `text-sm`); black `default` stays by name.
4. Soft status buttons (`info`, `success`, `warning`, `error`): `bg-<tone>/10 text-<tone> dark:bg-<tone>/20`. Progress and slider fills stay solid.
5. Lucide icons only (`@lucide/astro`), replacing Tabler SVGs so elements carry `.lucide`.
6. `motion-reduce:animate-none` on skeleton pulses and spinners.
7. `AlertTitle` renders `<div>`, not `<h5>`.
8. Combobox trigger carries `aria-label="Toggle suggestions"`.

Override stock size gaps per piece, not in stock: inputs/field/textarea/select are `h-11 text-base` (kit: `h-9 text-sm`), table heads use `text-muted-foreground`, alerts are `p-4 text-lg` (`Notice`: `px-4 py-3 text-sm`). Brand pills use `Tag`, not `Badge`.
