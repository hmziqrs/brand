<p align="center">
  <a href="https://brand.hmziq.rs">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/hmziqrs/brand/master/assets/logos/exports/hmziq/lockup.svg" />
      <img src="https://raw.githubusercontent.com/hmziqrs/brand/master/assets/logos/exports/hmziq/lockup-light.svg" alt="hmziq" height="48" />
    </picture>
  </a>
</p>

<h1 align="center">@hmziqrs/brand-core</h1>

<p align="center">
  <a href="https://www.npmjs.com/package/@hmziqrs/brand-core"><img src="https://img.shields.io/npm/v/@hmziqrs/brand-core?label=npm&color=cb3837" alt="npm version" /></a>
  <a href="https://bun.sh"><img src="https://img.shields.io/badge/Bun-1.5-f472b6?logo=bun&logoColor=white" alt="Bun 1.5" /></a>
  <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind_CSS-4.1%2B-06b6d4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4.1 or newer" /></a>
  <a href="https://github.com/hmziqrs/brand/blob/master/LICENSE"><img src="https://img.shields.io/badge/license-free_for_personal_use-blue" alt="License: free for personal use" /></a>
</p>

<p align="center">
  <a href="https://brand.hmziq.rs"><b>Website</b></a> ·
  <a href="https://brand.hmziq.rs/docs/"><b>Docs</b></a> ·
  <a href="https://github.com/hmziqrs/brand"><b>GitHub</b></a> ·
  <a href="https://github.com/hmziqrs/brand/blob/master/CHANGELOG.md"><b>Changelog</b></a>
</p>

The hmziq brand, framework-free. Everything not tied to a framework: the
theme tokens (`theme.css`), color math, the logo recipe, ring art, the Shiki
code theme, the Markdown plugins, shared app logic, and the site config,
vocabulary, recipes, message packs and runtimes both kits build on. Nothing in it
names a person or a site by default; the maker's own identity is the opt-in
`/presets/hmziq`.

The Svelte kit and the Astro kit are built on it. An Astro site on the kit never imports the theme by hand:
`@import "#brand/styles/index.css"` loads it.
A site without a kit imports the theme straight from here:

```css
@import "@hmziqrs/brand-core/theme.css";
@import "@hmziqrs/brand-core/sources.css";
```

`tones.ts`, `recipes.ts`, `site.ts` and `social.ts` hold class names Tailwind
has to see, which is what the `@source` line is for. Sites that don't use npm
can fetch the same file from `/theme.css` on the brand's Pages site (published by `.github/workflows/ci.yml` when `@hmziqrs/brand-core` is on npm).

`three` is an optional peer for the 3D scenes.

## What a site uses most

| Export             | What                                                                                                                                                                                                                                                                                                                                 |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/site`            | `defineSite(input)`: one site config per site (identity, nav, footer, socials, author, family, credit, preset, newsletter, feeds, share images, icons, theme) and the helpers on it: `link`, `isCurrent`, `isExternal`, `topicTone`, `date`, `handle`; `mergeSite`, `familyMaterial`                                                 |
| `/i18n/packs`      | `BRAND_LOCALES`, `BRAND_PACKS`, `brandPathPatterns`: Paraglide message packs exported under `./messages/*`; use `./dist/inlang-plugin.js` in `project.inlang/settings.json` for automatic BCP-47 language/script fallback                                                                                                            |
| `/credit`          | The kit's credit line: `CREDIT_LABEL`, `KIT_URL`, `resolveCredit`                                                                                                                                                                                                                                                                    |
| `/presets/hmziq`   | The kit maker's identity as an opt-in preset: `hmziq`, `hmziqSites`, `hmziqMaterial`. Only for hmziq's own sites                                                                                                                                                                                                                     |
| `/vocabulary`      | The types every piece speaks: `Picture`, `Link`, `NavItem`, `NavCta`, `FooterColumn`, `Social`, `Author`, `Newsletter`, `PostItem`, `TocItem`, `Channel`, `Width`, `Layout`, `Side`, `HeadingLevel`, `CategoryTone`                                                                                                                  |
| `/recipes`         | Class strings: `type` (display, title, headline, section, band, item, lede, body, small, label, number), `focusRing`, `measure`, `rail`, `iconSize`                                                                                                                                                                                  |
| `/social`          | The social registry: `socialPlatforms`, `platformOf`, `socialIcon`, `socialLabel`, `shareHref`, `shareOrder`                                                                                                                                                                                                                         |
| `/og`              | `ogCardFor`, `ogPathFor`, `ogCardSvg`, `renderOgPng`, `renderOgPngAsync`, `renderCoverPng`, `renderCoverPngAsync`, `OG_SIZE`, `COVER_SIZES`: build-time 1200×630 OG cards (with optional `logo`, `background`, and `encodePng`) and Facebook/X profile covers                                                                        |
| `/ask-ai`          | Static prompt link builders for ChatGPT, Claude, Perplexity, Grok, Google AI Mode and Gemini, preferring absolute `.md` twin or `/llms.txt` URLs                                                                                                                                                                                     |
| `/i18n/routing`    | `robotsText` (with RFC 9309 `ai: "allow" \| "search-only" \| "disallow"` and custom groups), `localizedSitemap`, `localizedAlternates`, `localizedChrome`, `isStaticAssetPath`, and locale path helpers                                                                                                                              |
| `/llms`, `/twins`  | `llmsText`, `llmsSectionsFromIndex`, and Markdown twin helpers (`baseLocale`-aware) for `/llms.txt` and `/*.md` endpoints                                                                                                                                                                                                            |
| `/brand-icons`     | 44 built-in CC0 brand and chain SVG glyphs (`BrandIconGlyph`, `si*`) used by `<BrandIcon>` without installing `simple-icons`                                                                                                                                                                                                         |
| `/code-tokenize`   | Shiki tokenizer (`tokenize`, `loadCodeLanguage`): synchronous on SSR, lazy per-language dynamic imports in browsers via the `"browser"` export condition                                                                                                                                                                             |
| `/theme`           | The theme runtime: `themeInitScript`, `getTheme`, `setTheme`, `toggleTheme`, `onThemeChange`                                                                                                                                                                                                                                         |
| `/page`            | The page lifecycle: `onPage(setup)` and `mountEach(selector, mount)`                                                                                                                                                                                                                                                                 |
| `/paths`           | `joinBase`, `stripBase`, `absoluteUrl`                                                                                                                                                                                                                                                                                               |
| `/head`            | `headTags(page, site, ctx)`, `ogLocaleTag`: every head tag on one origin, with automatic `og:locale` / `og:locale:alternate` and `noindex` canonical omission                                                                                                                                                                        |
| `/structured-data` | JSON-LD: `webSite`, `blog`, `blogPosting` (with `isPartOf`), `collectionPage`, `breadcrumbList`, `person`, `organization`, `docsJsonLd`, `jsonLdGraph`, `serializeJsonLd`                                                                                                                                                            |
| `/tokens`          | The theme precomputed for code that can't read CSS (Workers, React Native, email, OG renderers): `light` and `dark` colors as `hex`, `rgb`, `oklch`, `alpha` and `solid` (flattened over the background), `cssVars` (a token map the social renderers take), `radii`, `fontWeights`, `fontStacks`, `fonts` and `fontFiles()`         |
| `/email`           | Email-safe inline styles (`emailTokens`, `emailStyles`, `emailFonts`), `emailButton` and `renderEmailShell({ subject, siteName, siteUrl, unsubscribeUrl, bodyHtml, strings, preheader?, lang? })`, where `strings` is `{ reason(siteName), unsubscribe }` and the caller translates it. No Node or DOM: runs in Workers and browsers |
| `/icon-pack`       | `iconPackFiles`, `webManifest`, `buildIco`                                                                                                                                                                                                                                                                                           |
| `/consent`         | `readConsent`, `writeConsent`, `onConsent`                                                                                                                                                                                                                                                                                           |
| `/format`          | `formatDate`, `isoDate`                                                                                                                                                                                                                                                                                                              |
| `/vite`            | `brandSite()`, `brandTextures()`, `brandLucide()`, `brandSources()`, `brandI18n()`, and `brandPagefind()` Vite plugins for SvelteKit and non-Astro sites                                                                                                                                                                             |
| `/prose.css`       | The long-text styles under `[data-slot=prose]`                                                                                                                                                                                                                                                                                       |

Every module has its own export; there is no barrel. The full list is the
`exports` map in `package.json`.

## Stylesheets

The package root holds the stylesheets a kit or a site imports by file name.

| File                | What it holds                                                                                                    | Imported by                                                                                                                   |
| ------------------- | ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `theme.css`         | `palette.css` and `system.css` in one import: the tokens every site shares. Tokens only                          | The Astro kit (`src/styles/index.css`), the Svelte kit (`src/app.css`), both site heads (as text), the svelte-app boilerplate |
| `palette.css`       | The hmziq palette's values for every token in `paletteTokens`                                                    | `theme.css`, `SiteHead` as its default palette                                                                                |
| `system.css`        | The semantic mapping: colors as CSS variables for light and dark, mapped to Tailwind utilities                   | `theme.css`, sites using their own palette                                                                                    |
| `rings.css`         | Movement for `data-move` rings in an SVG; `data-paused` and reduced motion stop it                               | Both kits' `rings` component                                                                                                  |
| `logo.css`          | Movement for a Wordmark or Mark with a look (`data-look`); the brand's own logo never moves                      | Both kits' `mark` and `wordmark` components                                                                                   |
| `book.css`          | The closed 3D book (`data-slot="book"`), its faces and edges                                                     | Both kits' `book` components                                                                                                  |
| `glass.css`         | The edge, shine and grain of a frosted panel (`data-slot="glass"`)                                               | Both kits' `glass` components                                                                                                 |
| `materials.css`     | Metal drawn into shapes: a floor under the material keeps dark or light patches readable (`data-material-sheet`) | None in the kits; kept as a public export                                                                                     |
| `resolve-title.css` | Letters of a resolve title (`data-slot="resolve-title"`) resolving in from a blur                                | Both kits' `resolve-title` components                                                                                         |
| `prose.css`         | Long-form text under `[data-slot="prose"]`, in the post, page and compact sizes                                  | Both kits' `prose` blocks                                                                                                     |

## Custom palette

`theme.css` is two files: `system.css` holds the semantic mapping, the
light and dark variants and the Tailwind utilities every site needs, while
`palette.css` holds the hmziq palette's values. A site with its own colors
imports `system.css` and its own palette instead of `theme.css`:

```css
@import "@hmziqrs/brand-core/system.css";
@import "./palette.css";
```

A palette sets every token listed in `paletteTokens`
(`@hmziqrs/brand-core/palette`) in both `:root`/`.light` and `.dark`.
`hmziq-brand contrast` measures the pairs against `system.css`:

```sh
hmziq-brand contrast --theme src/palette.css
```

The Astro kit's `SiteHead` takes `palette` (the raw palette CSS) so the
head tags and `theme-color` follow the site's colors. Sites without the Astro
kit call `themeColors(paletteCss + systemCss)` from `@hmziqrs/brand-core/head`
for the same values. Point `theme` in `brand.config.ts` at the palette and
the colors rule skips it automatically.

The social card renderers in `@hmziqrs/brand-core/social/*` never read CSS:
they take a token map, and the site brings `@resvg/resvg-js` to draw with. Build it with `readTheme` from
`@hmziqrs/brand-core/color`, palette first, and pass one mode's tokens:

```ts
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";
import { color, readTheme, svgPaint } from "@hmziqrs/brand-core/color";
import { settings } from "@hmziqrs/brand-core/social/settings";
import { signedCard } from "@hmziqrs/brand-core/social/signed";

const path = (specifier: string) => fileURLToPath(import.meta.resolve(specifier));
const paletteCss = readFileSync("src/styles/palette.css", "utf8");
const systemCss = readFileSync(path("@hmziqrs/brand-core/system.css"), "utf8");
const theme = readTheme(`${paletteCss}\n${systemCss}`);
const fontFiles = settings.fonts.map((name) => path(`@hmziqrs/brand-core/assets/fonts/${name}`));
const png = signedCard({ Resvg, fontFiles, color, svgPaint }, theme.dark, {
  width: 1200,
  height: 630,
  site: { name: "acme", symbol: "Ac", host: "acme.dev" },
  title: "Notes on building things",
});
```

Without CSS at hand (a Worker, a script that only has the site config), pass
`cssVars.dark` from `@hmziqrs/brand-core/tokens` as the map, and let
`signedSite(site, symbol)` take the wordmark, byline and host from a `defineSite`
config (`signedPath(url, site)` gives the path in the corner). `ctx` takes
`fontFiles` (paths, for `@resvg/resvg-js`) or `fontBuffers` (bytes, for
`@resvg/resvg-wasm`); either `Resvg` class fits `ctx.Resvg` without a cast.

`signedCard` and `signedCardSvg` take the map as their second argument; the
`render` functions in `/social/og`, `/social/banners` and
`/social/thumbnail` read it from `ctx.theme.dark`.

## Built, not source

The export map points at `dist/`, built by `bun run --filter @hmziqrs/brand-core
build` (tsdown): the published package has to load in plain Node. A site's
`astro.config.ts` imports the Markdown plugins there, and Node refuses to
strip types from anything under `node_modules`. `bun install` builds it
(`prepare`). In a workspace, rebuild with `bun run --filter @hmziqrs/brand-core
build` after editing `src/`; the Astro integration warns in dev and fails a
build when `dist/` is stale.

Versioned with `@hmziqrs/brand-textures`, `@hmziqrs/brand-astro`, `@hmziqrs/brand-check` and
`@hmziqrs/brand-svelte` as one fixed group.

Free for personal projects with a visible credit. Commercial use, or no credit, needs a paid license. See [LICENSE](./LICENSE).
