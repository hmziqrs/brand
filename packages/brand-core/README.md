# @hmziq/brand-core

The hmziq brand, framework-free. Everything not tied to a framework: the
theme tokens (`theme.css`), color math, the logo recipe, ring art, the Shiki
code theme, the Markdown plugins, shared app logic, and the site config,
vocabulary, recipes, strings and runtimes both kits build on. Nothing in it
names a person or a site by default; the maker's own identity is the opt-in
`/presets/hmziq`.

The Svelte kit and the Astro kit ([docs/README.md](../../docs/README.md))
are built on it. An Astro site on the kit never imports the theme by hand:
`@import "#brand/styles/index.css"` loads it ([docs/integration.md](../../docs/integration.md)).
A site without a kit imports the theme straight from here:

```css
@import "@hmziq/brand-core/theme.css";
@source "../node_modules/@hmziq/brand-core/src";
```

`tones.ts`, `recipes.ts`, `site.ts` and `social.ts` hold class names Tailwind
has to see, which is what the `@source` line is for. Sites that don't use npm
can fetch the same file from `/theme.css` on the brand's Pages site.
[BRAND.md](../../BRAND.md) is the rulebook; `three` is an optional peer for
the 3D scenes.

## What a site uses most

| Export | What |
| --- | --- |
| `/site` | `defineSite(input)`: one site config per site (identity, nav, footer, socials, author, family, strings, credit, preset, newsletter, feeds, share images, icons, theme) and the helpers on it: `link`, `isCurrent`, `isExternal`, `topicTone`, `date`, `handle`; `mergeSite`, `familyMaterial` |
| `/strings` | `KitStrings`, the English defaults `kitStrings`, `resolveStrings`, `fill`: every word the kit's pieces write on their own |
| `/credit` | The kit's credit line: `CREDIT_LABEL`, `KIT_URL`, `resolveCredit` |
| `/presets/hmziq` | The kit maker's identity as an opt-in preset: `hmziq`, `hmziqSites`, `hmziqMaterial`. Only for hmziq's own sites |
| `/vocabulary` | The types every piece speaks: `Picture`, `Link`, `NavItem`, `NavCta`, `FooterColumn`, `Social`, `Author`, `Newsletter`, `PostItem`, `TocItem`, `Channel`, `Width`, `Layout`, `Side`, `HeadingLevel`, `CategoryTone` |
| `/recipes` | Class strings: `type` (display, title, headline, section, band, item, lede, body, small, label, kicker, number), `focusRing`, `measure`, `rail`, `iconSize` |
| `/social` | The social registry: `socialPlatforms`, `platformOf`, `socialIcon`, `socialLabel`, `shareHref`, `shareOrder` |
| `/theme` | The theme runtime: `themeInitScript`, `getTheme`, `setTheme`, `toggleTheme`, `onThemeChange` |
| `/page` | The page lifecycle: `onPage(setup)` and `mountEach(selector, mount)` |
| `/paths` | `joinBase`, `stripBase`, `absoluteUrl` |
| `/head` | `headTags(page, site, ctx)`: every head tag on one origin |
| `/structured-data` | JSON-LD: `webSite`, `blogPosting`, `breadcrumbList`, `person`, `organization`, `serializeJsonLd` |
| `/icon-pack` | `iconPackFiles`, `webManifest` |
| `/icons/<id>/*` | The rendered icon pack for each site in the hmziq preset (served only to sites using it) |
| `/consent` | `readConsent`, `writeConsent`, `onConsent` |
| `/format` | `formatDate`, `isoDate` |
| `/vite` | `brandSite()` (serves `virtual:hmziq/site`) and `brandTextures()` for sites without the Astro integration |
| `/prose.css` | The long-text styles under `[data-slot=prose]` |

Every module has its own export; there is no barrel. The full list is the
`exports` map in `package.json`.

## Built, not source

The export map points at `dist/`, built by `bun run --filter @hmziq/brand-core
build` (tsup): the published package has to load in plain Node. A site's
`astro.config.ts` imports the Markdown plugins there, and Node refuses to
strip types from anything under `node_modules`. `bun install` builds it
(`prepare`). In a workspace or submodule, rebuild after editing `src/`:
`bun scripts/ensure-built.ts` rebuilds only when the source changed, and the
Astro integration warns in dev and fails a build when `dist/` is stale.

Versioned with `@hmziq/brand-astro`, `@hmziq/brand-check` and
`@hmziq/brand-svelte` as one fixed group ([.changeset/README.md](../../.changeset/README.md)).

Free for personal projects with a visible credit. Commercial use, or no credit, needs a paid license. See [LICENSE](./LICENSE).
