# Changelog

Every release of the hmziq brand kit. `@hmziqrs/brand-core`, `@hmziqrs/brand-textures`, `@hmziqrs/brand-astro`, `@hmziqrs/brand-svelte` and `@hmziqrs/brand-check` share one version and ship together, each with this file. The site shows it at [brand.hmziq.rs/changelog](https://brand.hmziq.rs/changelog/).

The format is [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the versions follow [Semantic Versioning](https://semver.org/). Each release is a `## [version] - YYYY-MM-DD` heading, an optional one-line title in italics, then `### Added`, `### Changed`, `### Deprecated`, `### Removed`, `### Fixed` or `### Security` lists. Changes waiting for the next release go under `## [Unreleased]`. A change a site has to act on starts with `**Breaking:**` and has a `Migrate:` sub-item, so moving up a version means reading only those.

## [Unreleased]

### Added

- `atomFeed` takes `id`, for a feed that has to keep an earlier id. Without it the id is still the channel link.
- `hmziq-brand check` has a `hero-border` rule, on by default: a bottom border class on `HeroShell` is a finding.
  - Migrate: remove the class.
- Post covers take `srcset`: `cover: { src, srcset }` in `toPostItem`, and on any `Picture` drawn by `ThemedImage` or `PictureCard`.

### Changed

- **Astro:** a post cover imported through `image()` is resized to several widths, and `PostList`, `MagazineIndex` and `PostHeader` set `sizes`. Covers from `public/` load as before unless they bring a `srcset`.
- **Astro:** `<locale>/404/index.html` moves to `<locale>/404.html` after the build instead of being copied, so `/<locale>/404/` no longer answers 200.

### Fixed

- `AboutEssay` has no line between its hero and the next section.
- A 404 or 500 page has no `og:url`.
- The changelog button reads "Open the older release" when one release is folded.
- The default `llms.txt` note no longer says that every listed page has a Markdown twin.
- The `_headers` in the starters and the deploy guide cache `/pagefind/filter/*` and `pagefind-worker.js`.
  - Migrate: only if you keep your own `_headers`, add both rules.
- **Astro:** search finds a `pagefind` that is hoisted to the workspace root, instead of warning that it is not installed.

## [0.7.1] - 2026-12-30

_Fixes from moving seven repositories to 0.7.0: search, SvelteKit builds under Bun, the CLI, accessibility and localized sites._

### Added

- `brand-migrate` skill: repos with TLA+ specs check them with [everystate](https://github.com/mattzcarey/everystate) instead of `tla2tools.jar`, so they no longer need Java.
- `hmziq-brand init` and `hmziq-brand upgrade` add `patches/tsrs@7.1.0.patch` and its `patchedDependencies` entry to SvelteKit sites. `vite build` fails under Bun with `tsrs@7.1.0` without it. `hmziq-brand doctor` warns when the patch is missing or a Dockerfile installs without it.
  - Migrate: only if you build in Docker, add `COPY patches ./patches` before `bun install`. A site that already has this patch keeps its own file.
- `siBun`, `siRust` and `siGoogle` in `@hmziqrs/brand-core/brand-icons`.
- `PictureCard` accepts `sizes` and `srcset`, `SidebarInset` accepts `as="div"`, `TerminalBody` accepts `labels.region`, `atomFeed` accepts `icon` and `logo`, and `pageMarkdown` accepts `moreLabel`. `TerminalLineData` is exported from `@hmziqrs/brand-core/props`, and the new `@hmziqrs/brand-core/i18n/words` has the Arabic and Chinese labels that this release adds.

### Changed

- `ShaderMaterial` loads the shader code only when a live shader is on the page, and an eager `ThemedImage` loads only the default theme's file early.
- Importing `@hmziqrs/brand-core/events` no longer loads the `Banner`, `Rail` and `TabStrip` code.

### Fixed

- **Search:** the deploy guide and the kit's own site no longer delete `pagefind-worker.js`, which Pagefind needs to search off the main thread.
  - Migrate: if your deploy script deletes `pagefind-worker*`, remove that line.
- **`hmziq-brand hook` and `lint`:** a `tsconfig.json` with `contentMappers` no longer gives false errors under `bun lint`, and both commands follow the `[lint]` section of `bunfig.toml`.
- **`hmziq-brand init`:** the generated `bunfig.toml` passes `bun fmt --check`, `--force` keeps your `ignorePatterns`, and the skills go to the top of the git repository.
- **`hmziq-brand doctor`:** finds `bun lint` and `bun fmt` when it runs under Node in a Bun project, and finds a sitemap in `build/prerendered`.
- **Types:** the Astro kit's source has no type errors in a site that extends `@hmziqrs/brand-check/tsconfig.strict.json`.
- **Docs anchors:** `docsTocFromMarkdown` gives the same ids and labels as the rendered page, and repeated headings no longer share an id.
- **Copy buttons:** buttons in markdown code blocks keep their accessible name after a click, are labelled in the page's language (English, Arabic, Chinese), and now copy in the Svelte `Prose`.
- **Accessibility:** `TerminalBody` and `Table` can be scrolled with the keyboard and have a name, rail items, copy rows and linked list rows show the kit's focus ring, docs headings are no longer read with "Copy link to this heading", and the docs search close button is called "Close search".
- **Localized sites:** a site with locales also gets `<locale>/404.html`, so Cloudflare serves the translated 404. A page without a translation has a canonical that is one of its alternates, single-locale sites emit no `hreflang`, `NotFoundPage` links keep the locale, and the footer credit and changelog labels are translated in Arabic and Chinese.
- **Feeds and structured data:** `Blog` and `WebSite` nodes have different `@id`s (`#blog` and `#website`), and `rssFeed` indents `dc:creator` correctly.
- **Text shift:** an "Onest Fallback" font keeps text in place while Onest loads in Astro sites and the Svelte starter.
- `FooterFamily` picture marks line up with letter marks, inline code in changelog text stays left to right, `ShaderMaterial` no longer shows "Static preset preview" when the GPU is unavailable, and an unknown chain in a donate list is skipped.
- `cache-sweep.yml` in the deploy guide gives `actions: write` to its job only and fails when a delete fails.

## [0.7.0] - 2026-12-29

_Runtime and build optimizations, async OG rendering, hardened Cloudflare headers, sub-agent skills, and leaner starter dependencies._

### Added

- `renderOgPngAsync` and `renderCoverPngAsync` in `@hmziqrs/brand-core/og` with optional `encodePng` callback (for opaque Sharp PNG compression) alongside disk-cached OG generation.
- `jsonLdGraph`, `docsJsonLd` (`locale` and `description` options) in `@hmziqrs/brand-core/structured-data`, `isStaticAssetPath` in `@hmziqrs/brand-core/i18n/routing`, and precompiled `brandCnTables` (`@hmziqrs/brand-core/brand-cn-tables`).
- `packages/brand-check/test/skills.test.ts` validating bundled skills in CI against `skill-creator` frontmatter, line-limit, reference-link, and path hygiene rules.

### Changed

- **Runtime & build performance:** Shared WebGPU device/pipeline pool with 4-byte time uniform updates in shader rendering, lazy Shiki language loaders (`lang-loaders.ts`) and shared Shiki caching (`shiki-shared.ts`), `DocsSearch` Pagefind prewarm and parallel hit loading, `contain: layout style` isolation on code blocks and file trees, 48x48 WebP family marks, Astro `brand()` rewriting `@lucide/svelte` alongside `@lucide/astro`, faster `brand-check` HTML/git scanning (`engine-html.ts`, `git-batch.ts`), and `engines.node >= 24` across published kits.
- **SEO, i18n, & Cloudflare deploy:** `SiteHead` emits normalized `og:locale` and `og:locale:alternate` automatically and omits canonical links on `noindex` pages without explicit canonicals; `createI18nMiddleware` / `createI18nHandle` default `skip` to `isStaticAssetPath`; docs layouts emit Pagefind `group`/`locale` metadata spans; `_headers` adds 2-year HSTS, Pagefind WASM (`'wasm-unsafe-eval'` + `worker-src 'self'`), `img-src blob:`, `! Cache-Control`/`! Content-Type` detaches, `stale-if-error`, and immutable asset caching; `site-deploy` prunes unused Pagefind UI files, prefers `_redirects` HTTP 301s, and injects Early Hints.
- **Bundled skills & CLI:** Reorganized and deduplicated all four bundled agent skills (`brand-migrate`, `brand-ui`, `brand-translate`, `brand-i18n-audit`) with focused `references/` guides and harness-agnostic sub-agent playbooks; updated `hmziq-brand init` to sync full skill directory trees and skip UI-only skills under `--non-ui`; updated `hmziq-brand upgrade` to run SvelteKit's `check` script when `typecheck` is absent.
- **Docs, starters, & generator:** Updated docs guides (`install`, `upgrade`, `agents`, `packages`), Markdown twins, Arabic/Chinese guide packs, package READMEs, and starter configs (`prefetch`, `devToolbar: false`, non-inlined `.woff`/`.woff2` `assetsInlineLimit`); updated `scripts/generator/new-project.ts` to exclude all five `@hmziqrs/brand-*` packages from `minimumReleaseAge`, add `brand:check:source`/`i18n:check`/`doctor` scripts, and prune dead demo dependencies (`simple-icons`, `three`, `@tanstack/table-core`, `zod`) from generated consumer sites.

### Fixed

- SvelteKit `<head>` deduplication (removed hardcoded favicon from `src/app.html` and guarded `LocalizedHead` canonical emission when custom `head` is passed).
- Switched starter landing and example icons (`siGithub`, `siX`) from `simple-icons` to `@hmziqrs/brand-core/brand-icons`.

### Removed

- Removed unused `png-to-ico` from root `devDependencies`, unused `simple-icons` from `apps/site`, and redundant `@inlang/plugin-message-format` from `apps/site` and both starters (already bundled in `@hmziqrs/brand-core/dist/inlang-plugin.js`).

## [0.6.6] - 2026-12-29

_Faster CI, publish, and local checks with lazy block previews and shared caching._

### Changed

- `ci.yml` moves `bun run test` into a parallel `tests` job, runs lint checks in parallel, builds registries alongside the site, runs `check:a11y --no-build` and `bundle` in parallel, and updates `pages-bundle` to reuse `dist/registries` from the build artifact while polling npm packages concurrently.
- `publish.yml` splits `bun run check` into parallel `lint`, `types`, `tests`, `kits`, `packed`, and `a11y` jobs before publishing, and restores the Bun install cache in `publish`.
- `ci.yml` and `publish.yml` share a content-addressed `apps/site/dist` cache key via `.github/actions/site-dist-key`, and `cache-sweep.yml` caps stored `bun-install-*`, `dist-*`, and `site-dist-*` caches.
- `scripts/check-all.ts` caps CI concurrency to 2-3 workers; `scripts/check-a11y.ts` caches `apps/site/dist` locally by input hash.
- `apps/site` skips SSR for hidden Svelte demo tabs (`client:only="svelte"`) and switches `kit-astro.ts` and `kit-svelte.ts` to lazy dynamic imports.
- `check:packed` shares one Astro fixture install across `check-fresh-package`, `check-third-party`, and `check-neutral`, copies `check-fixture`'s install instead of reinstalling, and uses copy-on-write directory clones when available.

## [0.6.5] - 2026-12-29

_Rust-native TypeScript 7.1 toolchain, @sveltejs/package 4 layout, Bun-native init, and faster dev/check pipeline._

### Changed

- Typechecking moved to `bun check` with VoidZero's `tsrs@7.1.0` via root `workspaces.catalog` and `overrides`, alongside `@astrojs/ts-content-mapper`, `@sveltejs/ts-content-mapper`, unified root `tsconfig.json` project references, `tsdown@0.23.13`, `@types/bun@1.5.0`, and `svelte-check@4.8.2`.
- `@hmziqrs/brand-svelte` uses `@sveltejs/package@4.0.1` (`dist/src` and `dist/types` with `.d.svelte.ts` declarations), updates its `exports` map, checks `dist/src` in `brandSources()`, marks `@sveltejs/kit` as an optional peer dependency, and moves `$brand` to Vite's top-level `resolve.alias`.
- `hmziq-brand init` writes `bunfig.toml` `[fmt]` and `[lint]` settings under Bun and keeps `oxlint.config.*` and `.oxfmtrc.json` on Node.
- `shiki` is aligned to `^4.6.1`.
- `scripts/markup/normalize.ts` uses `htmlparser2`.
- Repo scripts and CI use `Bun.spawnSync`, run typechecks and tests in parallel, and keep Node opt-in in CI.
- Optimized `apps/site` dev startup and `bun run check` pipeline (lazy demo globs and Shiki grammars, single `brand-svelte` module graph, DAG scheduling, parallel `brand-check` tests and `check:a11y` sharding, stat fast paths in `ensure-built.ts` and `stamp.ts`, and `simple-icons` removed from client optimization).
- Updated `@astrojs/svelte` (`9.1.7`), `@astrojs/node` (`11.2.2`), `@astrojs/markdown-remark` (`7.4.0`), `@sveltejs/kit` (`3.7.0`), `@sveltejs/vite-plugin-svelte` (`7.4.0`), and `vite` (`8.4.6`).

### Fixed

- `hmziq-brand hook` fixes its Bun lint fallback.
- The `classes` rule in `@hmziqrs/brand-check` scans files faster.

### Removed

- Removed deprecated `@astrojs/check`, Microsoft's Go `typescript` package, root `parse5`, the unused `"esbuild"` entry in `trustedDependencies`, and unused `shadcn-svelte` in `boilerplates/svelte-app`.
- Generated Bun projects no longer include standalone `oxlint`, `oxfmt`, or `oxlint-tsgolint`.

## [0.6.4] - 2026-12-28

_Opt-in Ask AI bar, AI crawler rules for robots.txt, and static Markdown twin fixes._

### Added

- `@hmziqrs/brand-core/ask-ai` builds static prompt links for ChatGPT, Claude, Perplexity, Grok, Google AI Mode, and Gemini (with clipboard copy instead of an ignored query parameter), preferring absolute `.md` twin or `/llms.txt` URLs over the page URL.
- `AskAiBar` in `@hmziqrs/brand-astro` and `@hmziqrs/brand-svelte` renders `bar`, `compact`, and `sentence` variants with an optional lazy `Copy Markdown` action and `brand:ask-ai` event. `PostArticle` accepts an opt-in `askAi` prop.
- `robotsText` accepts `ai: "allow" | "search-only" | "disallow"` and custom `groups`, repeating root `allow` and `disallow` rules inside named AI groups per RFC 9309 and keeping `extra` lines under `User-agent: *`.
- `SitemapEntry.mdTwin` accepts a locale array so `localizedSitemap` emits Markdown alternates only for locales that have twins.

### Fixed

- `apps/site` and both starters emit `<link rel="alternate" type="text/markdown">` on pages with `.md` twins, including `/ar` and `/zh` roots in `boilerplates/svelte-app`.
- `apps/site` serves `/docs.md` and sets `mdTwin: ["en"]` on docs sitemap entries.
- `llms.ts` and `twins.ts` localize titles and paths using `baseLocale`, ignoring empty localized titles, and `llmsSectionsFromIndex` accepts `baseLocale`.

## [0.6.3] - 2026-12-27

_Facebook and X covers from one template._

### Added

- `renderCoverPng` in `@hmziqrs/brand-core/og` draws the cover of a Facebook page (1702 by 630) or an X profile (1500 by 500): the site name in the middle, over an optional `background` image that fades from the center. On Facebook the name stays in the middle third, so phone and computer crops keep it. `COVER_SIZES` has both sizes.
- `hmziq-brand find` answers "facebook cover", "x header", "cover photo" and similar needs with `renderCoverPng`.
- The Social images guide has a Profile covers section.

### Fixed

- The title of `WindowChrome`, and of the product, terminal and drag windows built on it, sits in the middle of the window. It was centered in the space left beside the dots.

## [0.6.2] - 2026-12-27

_New README badges._

### Changed

- The badges in the root and package READMEs are rounded, with gray labels and a color for each tool.
- 0.6.1 was not published to npm, so its README changes ship in this release.

## [0.6.1] - 2026-12-27

_New READMEs, with an animated before and after._

### Changed

- The root README shows an animation of six pages with and without the kit, and has badges for CI, releases and the stack.
- Each package README has the logo, badges and links at the top.
- The `@hmziqrs/brand-check` README says the `hmziq-brand` command runs on Bun.

## [0.6.0] - 2026-12-27

_One social image template, with your own logo and background._

### Added

- The social image template takes a `logo`, an SVG string or `{ data, mime }`, drawn in place of the letter tile, and a `background` image with a left fade you can set. `renderOgPng`, `ogCardFor` and `signedCard` take both, and `site.og` takes `logo` and `logoSize`. Cards without them look as before.
- `hmziq-brand find` answers "og image", "social card", "link preview image" and similar needs with `renderOgPng`, and `show renderOgPng` explains how to draw one.
- `brand.hmziq.rs` has a Social images guide.
- `new-project` takes `--description`.

### Changed

- **Breaking:** the social images in the kit's exports use the current template. The old layout with the large letter tile is gone.
  - Migrate: if a site has a static `og.png` copied from the old exports, delete it and draw the image with `renderOgPng`.

### Fixed

- The links in the contour footer are all the same color. A mask faded the lower ones to grey.
- A new project's social image and its alt text no longer carry the starter's description or "by Example author".
- `new-project` no longer says to replace `og.png`, which the build draws.

## [0.5.5] - 2026-12-26

_A contour line footer, and page views counted once._

### Added

- `SiteFooter` takes `backdrop="contour"`: contour lines drift behind the whole footer, with frosted links and a large site name.
- A `ContourField` piece, `mountContourField` in `@hmziqrs/brand-core/motion/contour-field`, and a `veil` option on `FooterShell` that drops the divider lines and frosts its content.

### Fixed

- Firebase Analytics counts each page once. Newer Google Analytics properties also sent their own page view, which doubled the visits.

## [0.5.4] - 2026-12-25

_Working analytics, better docs search and keyboard use, and shaders that recover from a lost GPU._

### Added

- `Mark` takes a `square` color, and a `FamilyEntry` can set its own `square` for the footer.
- The footer of `brand.hmziq.rs` links to `/blocks/` and `/tools/`, and the tools pages are open to search engines.
- `ShaderMaterial` says when the live preview takes longer than usual to start. Set the text with the optional `slow` label.
- `startLiveShader` in `@hmziqrs/brand-core/shaders/mount` runs a live shader and starts it once more after a lost GPU.
- `splitAtCount` in `@hmziqrs/brand-core/i18n/plural` splits a counted label around its number.

### Changed

- The marks in `FooterFamily` keep the brand orange square on every site, whatever that site's theme color is.
- The tools on `brand.hmziq.rs` have a new layout: the preview and the controls stay in view together, and each tool sorts its controls into Looks, Adjust and Export. The `/tools/` page shows a picture of each tool.
- `Mark` loads a smaller texture up to 56 px, which cuts the family footer's textures from 379 KB to 80 KB.

### Fixed

- `TabStrip` no longer scrolls vertically or shows a scrollbar.
- The tools pages on `brand.hmziq.rs` line up with the header and footer.
- The logo and ring tools show the real site names, and the carbon tool shows carbon in browsers without WebGPU.
- Firebase Analytics works under the security policy of new projects and on `brand.hmziq.rs`. The old policy blocked Google's tag, so no visits were counted. Existing sites that use analytics: in `_headers`, add `https://www.googletagmanager.com` to `script-src`; add `https://*.google-analytics.com` and `https://*.googletagmanager.com` to `img-src`; and add `https://firebase.googleapis.com`, `https://firebaseinstallations.googleapis.com`, `https://*.google-analytics.com`, `https://*.analytics.google.com` and `https://*.googletagmanager.com` to `connect-src`.
- With `consent: true`, analytics stops as soon as a visitor withdraws consent, and resumes if they grant it again.
- `theme_change` records the visitor's first toggle and no longer fires on page navigation.
- Visitor tweaks stay applied after client-side navigation.
- Markdown keeps text such as `10:30` and `node:fs`, and contents labels keep `{ } < >`.
- `ShaderMaterial` starts once more after the browser loses the GPU, instead of staying a still picture until a reload. It no longer hides its poster over an empty canvas, and GPU failures show the translated `gpuUnavailable` label.
- `DocsReference` lists the headings of the open page after you switch pages, also on narrow screens.
- `DocsSearch` no longer replaces newer results with those of a slower, older search.
- Pressing Enter to confirm Chinese or Japanese text no longer opens a result in `DocsSearch`, `SearchModal` or the Astro `CommandPalette`.
- Cmd-click and Ctrl-click on results in `DocsSearch` and `CommandPalette` open a new tab and leave the current one alone.
- `ConsentBanner` moves keyboard focus to the first switch on Choose, and back on Back.
- Svelte: `SearchModal` keeps the highlighted result in view, `MagazineIndex` shows covers on its large cards, and `NavBar` marks the current page in dropdowns.
- `hmziq-brand doctor`, `review` and `check` read `dist/client` for sites with an Astro server adapter.
- `hmziq-brand check` covers built pages in folders named `build`, `vendor`, `coverage`, `dist` or `paraglide`, and reads Svelte markup after closing tags such as `{/if}` correctly. You may see new findings.
- `hmziq-brand review --out` keeps an existing `.gitignore`.
- `hmziq-brand upgrade` refreshes the brand skills in the site's folder and every folder above it in the repository, also when the packages are already on the latest version.
- The `empty-link` rule accepts `<label for>` on Starwind controls.
- `NewsletterForm` and `ContactForm` no longer add a trailing slash to the address they send to.
- Filtering the Astro changelog hides the whole row, and the timeline line disappears when nothing matches.
- Escape in the phone menu returns keyboard focus to the menu button.
- `labels.read` works on every `PostList` card, and `TopicCards` shows the post count once.
- Docs search excerpts no longer start with the group and locale, and docs breadcrumbs use the menu group's name.
- The docs search button has a name on phones, and the two side columns of docs pages have different names for screen readers.
- New projects allow WebAssembly and `blob:` images in their security policy, so docs search finds words in the page text. Existing sites: add `'wasm-unsafe-eval'` to `script-src` and `blob:` to `img-src` in `_headers`.
- Docs search on `brand.hmziq.rs` finds words in the page text, and the icon generator exports pasted SVGs and says when an export fails.
- On phones, the tools on `brand.hmziq.rs` stay in view when you change tabs, and keyboard focus no longer hides behind the preview.
- The lattice tool exports Svelte code, the ring tool loads back its "Still" look, and damaged saved settings no longer leave a tool blank.
- `@hmziqrs/brand-textures` now includes `CHANGELOG.md`, like the other packages.

### Security

- The Svelte starter is locked to Vite 8.4.5. Vite 8.3.0 to 8.3.6 allows remote code execution through a dev server exposed to the network (GHSA-p4f5-76q4-ffq7). If your site's lockfile has one of those versions, run `bun update vite`.

## [0.5.3] - 2026-12-23

_Website icon generator, supernsh in the family footer, and new-tab footer links._

### Added

- Added `/icons/` (localized in `en`, `ar`, and `zh`) to `brand.hmziq.rs`: generate circular social avatars, 22% rounded brand tiles, and full-bleed squares from family presets, custom monograms, or uploaded SVGs, and export standalone SVG, PNG, or a complete web + social `.zip` pack.
- Added `supernsh` (`Sn`, `https://supernsh.dev`) to `hmziqSites` in `@hmziqrs/brand-core/presets/hmziq`, bringing it into the family footer and generated social assets.

### Changed

- All links in `SiteFooter`, `FooterFamily`, `FooterColumns`, `FooterSocials`, `FooterBrand`, and `FooterBottom` (both Astro and Svelte) now open in a new tab (`target="_blank" rel="noopener noreferrer"`), keeping `mailto:` untouched.

## [0.5.2] - 2026-12-23

_Browser accessibility fixes and starter route cleanup._

### Fixed

- `TabStrip` segmented active items now use `text-foreground` in light mode (keeping `text-brand-ink` in dark mode) to meet WCAG AA contrast on the tinted active background.
- `CopyRow` command and URL scroll regions now carry `tabindex="0"` for keyboard scrolling in both Astro and Svelte, with matching `a11y_no_noninteractive_tabindex` compiler filters in `brand-svelte` and `svelte-app`.
- Block preview iframes on the docs site now mirror parent theme changes via `brand:theme-set`.

### Removed

- Removed leftover hardcoded `zh/feed.xml` and `zh/feed.atom` routes from `boilerplates/svelte-app`, which were superseded by the dynamic `[locale]` feed routes.

## [0.5.1] - 2026-12-23

_RTL component fixes, consistent search modal spacing, and translated docs._

### Fixed

- `DocsSearch`, `CommandPalette`, and `SearchModal` now use consistent 24px inline rails, symmetric 48px header/footer bars, borderless unpadded search inputs, and `inset-x-0 mx-auto` `<dialog>` centering in RTL.
- Fixed RTL layout, directional icons, and bidi isolation across `brand-core`, `brand-astro`, and `brand-svelte`: `Book` 3D rotation and faces, `Prose` inline code and table padding, `CodeBlock` pre direction, `Calendar` Arabic narrow weekday headers, `Carousel`, `Sheet`, `Sidebar`, `Tooltip`, `Progress`, `CopyRow`, `BigNumbers`, `RollingNumber`, `MetricTrend`, `Kbd`, `InputOtp`, `AppMock`, `PostHeader`, `CommentList`, `NotificationList`, `RailItem`, and `SurfaceTile`.
- Fixed the `Slider` and `PostContents` infinite `MutationObserver` loop under RTL.

### Changed

- Localized all 66 docs pages into Arabic (`/ar/docs/...`) and Simplified Chinese (`/zh/docs/...`) with Paraglide messages, `[locale]/docs` routes, sitemap entries, and localized search.
- Trimmed and redesigned `/rules/` (using `RingGauge` stats and an open unnumbered layout) and `/stack/` (using `Rings` and a cardless 3-column index with `simple-icons` glyphs).

## [0.5.0] - 2026-12-23

_Support any locale without per-language code._

### Added

- `@hmziqrs/brand-core/dist/inlang-plugin.js`, an Inlang message plugin. A locale reads the messages of its language and writing system, then its own file, so `ar-SA` gets Arabic and `zh-CN` gets Chinese without listing `ar` or `zh`. A writing system with no file, such as `zh-TW`, stays in the base locale. Use it in `project.inlang/settings.json` in place of `@inlang/plugin-message-format`:
  `"modules": ["./node_modules/@hmziqrs/brand-core/dist/inlang-plugin.js"]`

### Changed

- The starters serve added languages from one `[locale]` route tree using subpath imports (`#src/*`, `#lib/*`, `#root/*`). Adding a language takes its code in `locales` and its messages.
- Letter spacing is reset by text direction alone. Set `dir` on any right-to-left text inside a left-to-right page.

### Fixed

- `hmziq-brand i18n` no longer crashes on scripts Unicode does not encode in `\p{sc=}` (such as `Aran` and `Jpan`).
- `textDirection` checks known right-to-left ISO 15924 scripts before falling back to `Intl.Locale.getTextInfo()`, fixing RTL languages where runtimes default to `"ltr"` (`ku-Arab`, `az-Arab`, `kmr-Arab`, `ky-Arab`, `tk-Arab`, `sam`, and `und-<RTL_SCRIPT>`).
- `matchLocale` matches both language and maximized script so cross-script tags (`zh-TW` vs `zh-CN`, `sr-Latn` vs `sr-Cyrl`, `pa-Arab` vs `pa-Guru`) do not match each other.
- Locale helpers normalize underscore separators (`_`) to `-` before passing tags to `Intl.Locale`.

## [0.4.7] - 2026-12-23

_Subpath alias imports across apps and starters._

### Changed

- `apps/site`, `boilerplates/astro-app`, and `boilerplates/svelte-app` use package subpath imports (`#src/*`, `#root/*`, `#lib/*`, `#brand/*`) instead of parent-relative (`../`) imports.
- Added the no-parent-relative-imports rule to `AGENTS.md` and enforced it in `scripts/check-parity.ts` (exempting `kit/visual/`, generated `paraglide/`, and `apps/site/src/components/docs/catalog.ts`).
- Regenerated `packages/brand-astro/registry.json`, `packages/brand-svelte/registry.json`, and `packages/brand-roster/registry.json`.

## [0.4.6] - 2026-12-23

_Sitemap defaults point to sitemap-index.xml._

### Changed

- `headTags`, `site-head.astro`, and `site-head.svelte` fall back to `/sitemap-index.xml` instead of `/sitemap.xml` when a site leaves `sitemap` unset.
- `brand.hmziq.rs` serves `/sitemap-index.xml` and `/sitemap-0.xml`, names `/sitemap-index.xml` in `robots.txt`, and redirects `/sitemap.xml` to `/sitemap-index.xml`.

## [0.4.5] - 2026-12-22

_Selected segmented tabs use the brand orange in light mode._

### Changed

- The selected item of a segmented `TabStrip` shows its label in `text-brand-ink` in light mode too, as it already did in dark mode. This reverses the earlier move to `text-foreground`. In light mode the label has a contrast of about 2.4:1 on its `bg-primary/10` fill, below the 4.5:1 that WCAG AA asks for. In dark mode it is 5.7:1. The contrast check already waives this color pair in light mode. Fills and line tab strips are unchanged.

## [0.4.4] - 2026-12-22

_Heroes run behind the header, and long commands scroll to their end._

### Changed

- A `HeroShell` with a `stage` that comes first in `<main>` starts at the top of the page and runs behind the sticky header. The content keeps its distance from the header, and `<main>` loses its top padding on that page.
- The `brand-migrate` and `brand-ui` skills say to draw app screens from the repository's own data when it has any, and not to frame an opaque window in glass.

### Fixed

- A long command or link in `CopyRow` scrolls to its end. It was cut off with "…" while also scrolling. A fade now marks the side that has more, and the text scrolls up to the row's edge.

## [0.4.3] - 2026-12-22

_Every kit link follows the site's trailing slash setting._

### Added

- `trailingSlash` in the input of `standardNotFoundPage`, `standardFaqIntro`, `llmsText` and `absoluteEntryUrl`, and in the site passed to `localizedAlternates` and `localizedSitemap`.
  - Pass `trailingSlash: site.trailingSlash` where your site calls them. The kit's own components read it from the site config.

### Fixed

- Every link and canonical URL the kit writes follows the site's `trailingSlash`: `localizeHref`, `LocaleSwitcher`, `LocalizedHead`, `Byline`, `NotFoundPage`, `DocsLayout`, and post links in feeds and Markdown twins. Feed item ids stay the same. A site that does not set it gets the same links as before.
- The docs index in `DocsSidebar` and `DocsReference` opens in the same tab. It was marked as an external link.
- `astro build` after a kit update renders Markdown again. It reused headings from the old version, which failed `empty-link`.
- All links in a new project match the trailing slash of its pages.
- Definitions in `RichBlocks` keep their text next to the term when a neighbor is taller.

## [0.4.2] - 2026-12-22

_New Svelte projects build again._

### Changed

- The home pages of both starters open with `HeroShell` and a window that shows the first lines of the site's own `site.ts`. The window sits on the site's material, or on the plain page when the site has none.

### Fixed

- A new Svelte project builds again. The generator replaced the root layout that lists the docs pages, so Arabic and Chinese pages linked to docs that are not translated.
- A new Svelte project sets `trailingSlash: "always"` in `src/lib/site.ts`, the value its pages are served with, so header, footer and docs links no longer redirect.

## [0.4.1] - 2026-12-22

_Docs links keep their trailing slash, and review finishes when a screenshot fails._

### Added

- `link-slash` warns about same-site links whose trailing slash differs from the linked page's canonical path.
- `trailingSlash` in the docs site config and in the locale routing options.
- `empty` in the `DocsSearch` labels.
- `ThemedImage` takes `dark`, a second source shown in dark mode. `image` is then the light one.
- `hmziq-brand find` has one answer for a closing call to action: `<Section band="orange">`.

### Changed

- `hmziq-brand review` captures the landing page of brand.hmziq.rs from top to bottom. It no longer compares with gpui-starter, whose live site does not use the kit yet.
- `hmziq-brand find` leads more hero searches to `HeroShell`, and `Hero` is now a piece not to use. A search that names such a piece prints the warning from `show` and the piece to use instead.
- `empty-search` fails a docs search whose list is empty, also when the search index is built.
  - Migrate: pass `docsSearchItems(pages, locale, hrefFor)` to `DocsSearch`.
- `hmziq-brand upgrade --dry-run` works on a git tree with changes.
- The skills cover the footer's command and version, the hero and closing band, real app screenshots, testing an unpublished kit, social images per page, and Playwright for `review`.

### Fixed

- `hmziq-brand review` tries a failed capture three times and goes on with the other pages. It lists the captures still missing at the end and exits 1. Before, the first failure stopped the whole run.
- `hmziq-brand doctor` says to rebuild first when a check fails on a build older than the sources or the installed kit. Before, it reported a gray dark card that the new kit had already fixed.
- `brandTextures()` prints a warning in a SvelteKit build when a page uses a material without its textures.
- The badge on `PricingCard` sits beside the plan name. On a phone it covered the art.
- Labels in a segmented `TabStrip` stay on one line, and the tabs in the `tunnel-share` template wrap on a phone. The last ones were cut off.
- The title, counts, filters and list on `ReleaseTimelinePage` are evenly spaced. The gaps were added twice.
- In the Svelte starter, error pages link to English docs when a page is not translated, and use the site's social image. Both led to pages that do not exist.
- Docs sidebar, pager and search links follow the site's `trailingSlash`.
- Heading anchors no longer add a "#" to table of contents labels, and they have an accessible name by default.
- `empty-link` reports heading anchors whose only name is "#". After updating without `hmziq-brand upgrade`, delete `.astro` and `node_modules/.astro`, because Astro caches the old anchors.
- `CopyRow` keeps a command on one line and scrolls inside the row.
- A closing `Section` with a `band` touches the footer.
- `DocsSearch` shows a message when it has no pages.
- Inline code that wraps no longer leaves an empty chip.
- Code in a `ProductWindow` panel has enough contrast on every texture.
- `hmziq-brand i18n` compares message content instead of file times, and names the folder to delete when it has only file times.

## [0.4.0] - 2026-12-22

_One look for each job, with the family header and footer built in._

### Added

- `defineSite` takes `footer.backdrop`, `footer.command` and `footer.status`. `SiteFooter` reads them when the props are not passed, so `<SiteFooter />` draws the full footer. Pass `command={false}` or `status={false}` to drop one on a page.
- `defineSite` takes `material`, which defaults to the family entry's material. `ShaderMaterial`, `Banner`, `ProductWindow`, `WashGlow` and `AboutEssay` use it when no `preset` is passed. A site with no material and no `preset` draws none.
- `DocsLayout` takes `nav` and `footer` props, the same as `SiteLayout`.
- `localizedChrome` and `sitemapIndex` in `@hmziqrs/brand-core/i18n/routing`. The first localizes the nav, call to action and footer links of a site config. The second writes a sitemap index.
- `docsSearchItems` in `@hmziqrs/brand-core/docs-reference` turns docs pages into `DocsSearch` items.
- Hovering or focusing the site name in the header or footer fills it with the site's material and shows small twinkling stars. A site without a material uses the brand orange. With reduced motion there are no stars. `Wordmark` and `FitWordmark` take `glint` for this.
- The hmziq family lists gpui-form.
- `new-project` takes `--material`. A known family site gets its own symbol, material and the hmziq preset.
- `hmziq-brand review` screenshots the built site at 1440 and 390 wide, in dark and light, and puts its header and footer next to the reference sites. It fails on sideways scrolling, console errors, a heading with its text beside it, glass on the plain page and glass inside glass.
- `hmziq-brand check` has 15 new rules, on by default in the `hmziq` profile: `site-chrome`, `sticky-nav`, `flat-mark`, `section-lede`, `section-lede-prop`, `split-heading`, `gray-band`, `post-rows`, `material-use`, `glass-ground`, `unique-title`, `shared-og`, `empty-link`, `missing-asset` and `empty-search`.
  - The `brand()` Astro integration runs the page rules at the end of the build, so an Astro build can fail on them. There `missing-asset` is a warning, because a later step can still add the file. To delay one, list it under `warn` or `exempt` in `brand.config`. `glass-ground` is always a warning.
- `hmziq-brand find` prints one answer for posts, changelog, FAQ, cards, hero, section headings, materials and glass, marked `USE` and followed by its rule. `hmziq-brand show` says when a piece is not the one to use.
- `hmziq-brand upgrade` moves every `@hmziqrs/brand-*` package to the latest version, clears the build caches, refreshes the copied skills, runs the type check, build, `check` and `doctor`, and lists what the new version rejects. It needs a clean git tree and never commits. `--dry-run` prints the steps.
- `hmziq-brand doctor` checks the hmziq preset and maker, `@hmziqrs/brand-textures`, the favicon, the web manifest's name, the sitemap and robots.txt, and the dark `--card` color. It warns when a brand package is behind the latest version on npm.

### Changed

- **Breaking:** `NavBar` is sticky by default, and `data-sticky` is `"true"` or `"false"` instead of present or absent.
  - Migrate: remove `sticky` where you pass it, pass `sticky={false}` to a bar that must scroll away, and change CSS that selects `[data-sticky]` to `[data-sticky="true"]`.
- **Breaking:** The hmziq preset sets `signature: false`, `credit: false` and `footer.backdrop: "heat"`. A footer with a backdrop uses the columns layout and shows social links only when you pass `socials`.
  - Migrate: remove these settings from your site config and `SiteFooter` props. To keep another footer, set `footer.backdrop: "none"`.
- **Breaking:** On a site with nav links, `DocsLayout` shows `NavBar` with the docs search instead of `DocsHeader`.
  - Migrate: remove a `header` slot that repeats the site's nav bar. To keep the old header, pass `DocsHeader` in the `header` slot.
- **Breaking:** `PostHeader` defaults to `width="wide"`, `align="start"` and `coverMode="band"`, and `PostArticle` to `contents="float"`.
  - Migrate: remove these props where you pass the same values. To keep the old layout, pass `contents="inline"` and `header={{ align: "rail", coverMode: "frame" }}`.
- **Breaking:** `DocsSearch` requires `items`, and `DocsHeader` requires `searchItems`.
  - Migrate: pass `docsSearchItems(pages, locale, hrefFor)`.
- Each initiative in the hmziq family has one material: the freeoxide sites use copper-sweep. hmziq, Blog, Labs and claude-multi are personal projects and have none.
- **Breaking:** `ShaderMaterial`, `ProductWindow`, `WashGlow` and `Banner` no longer fall back to a fixed material.
  - Migrate: pass `preset`, or set `material` in the site config.
- **Breaking:** `Glass` has one look, frosted. It no longer accepts `variant`.
  - Migrate: remove `variant`, and change CSS that selects `[data-glass]` to `[data-slot="glass"]`.
- Menus, search dialogs, the sticky header, the `SurfaceTile` caption and picture tags use the same frosted surface. Its `frost` and `frost-ink` utilities are in `system.css`.
- `BrandHero` with `panel`, and `AboutEssay` on a site with a material, put the title and the lede on one frosted panel.
- `FaqSection`, `AboutPage`, `AboutEssay`, `ContactDirect`, `CvPage`, `SettingsSection`, `SkeletonSettings` and `ReleaseNotes` put the heading above its content at every width.
- **Breaking:** `Timeline` uses the rail by default and `ReleaseTimeline` always does.
  - Migrate: remove `rail` from `ReleaseTimeline`.
- `TerminalLine` wraps long lines by default. Pass `wrap={false}` to keep a line whole.
- `FaqPage` and `ContactPage` have the page padding built in. A `class` with your own padding still replaces it.
- The questions in `PricingPage` and `ContactDirect` line up with the rest of the page.
- The starters serve `/sitemap-index.xml`, which points to `/sitemap-0.xml`. `/sitemap.xml` redirects to the index.
- `new-project` puts the icons in one folder (`public/` for Astro, `static/` for SvelteKit), removes the template's `icons/` folder, and stops if they do not render.
- A finding that repeats on many pages is printed once, with the number of other pages.
- The `grey-surface` message suggests `OutlineCard` or `Glass`. It no longer suggests a gray fill.
- The large site name at the bottom of `SiteFooter`, and a footer `signature`, are at most 88px tall instead of filling the page width.

### Removed

- **Breaking:** `SiteFooter` and `footer.backdrop` accept only `"heat"` and `"none"`. The `dot`, `glyph`, `hatch`, `material` and `voxel` backdrops are removed, with the props only they used: `hint`, `contact`, `cta` and `preset`, the `FooterCta` type, and the `top` slot of `FooterShell`.
  - Migrate: use `"heat"` or `"none"`. Put a contact link in `columns`, and a closing call to action above the footer.
- **Breaking:** `PixelName` and `VoxelField` are removed, with `mountPixelName` and `mountVoxelField`. So is `linkClass` on `FooterColumns`.
  - Migrate: use `DotName` for a site name in dots, and `HeatField` or `DotField` behind content.
- **Breaking:** `Section` no longer accepts `band="gray"`.
  - Migrate: remove the prop, or use `band="brand"` or `band="orange"`.
- **Breaking:** `PostList` no longer accepts `variant="list"` or `variant="archive"`.
  - Migrate: remove the prop for cards, or use `variant="pictures"`.
- **Breaking:** `FaqDocument` and `@hmziqrs/brand-core/faq-document`.
  - Migrate: use `FaqPage` for a page and `FaqSection` for a section.
- **Breaking:** `ReleaseDesk`.
  - Migrate: use `ReleaseTimelinePage`.
- **Breaking:** `ReleaseNotes` no longer accepts `variant="tagged"`, `"columns"` or `"tabs"`, or the `kinds` label. `Timeline` no longer accepts `variant="stack"`.
  - Migrate: remove the prop.
- **Breaking:** `MaterialCard`, `MaterialGrid`, `MaterialStage`, `MaterialText`, `MaterialTextTweaker`, `@hmziqrs/brand-core/material-text`, `material-text.css` and `motion/hover-grid`.
  - Migrate: use `SurfaceTile` for a linked card, `ShaderMaterial` behind a hero, and `ProductWindow panel` around a product. Set text in a plain color.
- **Breaking:** `LiveBentoCard`, the `live-carousel` modules and the `live` message pack.
  - Migrate: use `Carousel` or `SurfaceTile`, and remove the `brand-core/messages/live/{locale}.json` line from `project.inlang/settings.json`.
- **Breaking:** `SitePage` and `PictureCard` no longer accept `layout`. `PictureCard` no longer accepts `picture` or `size="row"`.
  - Migrate: remove the props. An aside follows the body, and a picture sits above its text.
- **Breaking:** The `Layout` type in `@hmziqrs/brand-core/vocabulary`.
  - Migrate: write the union you need.

### Fixed

- A `ProductWindow` on a material stays dark in the light theme, like `TerminalWindow`. Orange code was hard to read on pale glass.
- `NavBar` no longer overflows on phones and tablets. The language button shows only its icon below 1280px, and the GitHub and secondary links stay in the menu until there is room for them.
- The Svelte `DocsSearch` lists every page before you type, like the Astro one. It opened empty.
- The Astro `DocsLayout` header shows its search. The header treated an unused `search` slot as filled and left the space empty.
- The commitment cards in `AboutEssay` line up with the sections around them.
- The search in `DocsReference` finds the reference's own pages.
- In the starters, `/docs/`, tag pages and category pages have their own titles, and every page has its own social image. The social images of Svelte tag and category pages were missing.
- The Chinese tag and category pages in the Astro starter have Chinese headings.
- An Astro build knows the site's family, so `flat-mark` runs there.
- The `tunnel-share` template is an outlined card. It was glass on the plain page.
- `hmziq-brand find glass` no longer suggests the removed `variant="frost"`, and the find choices no longer name removed pieces.
- The `#` link beside a heading in posts and docs shows on hover and keyboard focus. It had no styles, so it always showed.
- An Astro build that uses a material without `@hmziqrs/brand-textures` installed fails with the install command. Both dev servers print a warning when a page asks for a missing texture. Before, the marks rendered flat with no message.

## [0.3.6] - 2026-12-22

_Folder trees fold, and docs pages set their own head tags._

### Added

- Folders in a Markdown folder tree open and close. They start open, work from the keyboard and need no script.
- `DocsLayout` takes a `meta` prop, merged over the head tags it builds. Use it to add the site name to a docs title, link the page's `.md` and `.txt` twins, or pass `structuredData`.

### Changed

- A folder tree with nested entries gives names and notes equal columns, so notes stay in place when a folder closes. A flat list still fits its names.

## [0.3.5] - 2026-12-21

_Folder trees, flow diagrams and YAML in Markdown and code blocks._

### Added

- A Markdown fence that draws a folder tree with `├──` and `└──` renders as a nested list with folder and file icons, and lines up the `#` notes in one column. It works in a `tree`, `text` or untagged fence, and a `tree` fence also reads plain indentation. The plugin is `fileTree` from `@hmziqrs/brand-core/markdown/file-tree`.
- A `flow` Markdown fence draws a sequence: each unindented line is a stage on a vertical line, and indented lines are its steps. `#` starts a note and backticks mark code. The plugin is `flow` from `@hmziqrs/brand-core/markdown/flow`.
- `brand()` and `createMarkdownProcessor` include both plugins. A site that passes its own `tree` or `flow` grammar no longer sees it used: those two fence names are now drawings.
- `CodeBlock` and `CodeLines` highlight `yaml`.

## [0.3.4] - 2026-12-21

_Simplified Chinese, corrected Arabic wording, and stacked section headings._

### Added

- `@hmziqrs/brand-core` ships Simplified Chinese (`zh`) for every message pack, next to English and Arabic. `BRAND_LOCALES` includes `"zh"`.
  - To use it, add `"zh"` to `locales` in `project.inlang/settings.json`. If you run `hmziq-brand i18n --strict`, also pass `--term previous`, because Chinese uses different words for a previous page and a previous set of shader looks.
- The Astro and SvelteKit starters include Chinese sample docs, blog posts and feeds.
- brand.hmziq.rs has a language switcher for English, Arabic and Chinese. It translates the shared navigation and footer labels. The page content is in English.

### Changed

- `Section` and `SectionHead` stack the heading and lede by default.
- `MagazineIndex` shows its older posts as picture cards instead of numbered rows.
- The dark `--card` color now matches `--background`.

### Removed

- **Breaking:** `Section` and `SectionHead` no longer accept `layout="split"`.
  - Migrate: remove the prop, or use `layout="stack"` or `layout="center"`.
- **Breaking:** `PostList` no longer accepts `variant="rows"`.
  - Migrate: use `variant="pictures"` or `variant="cards"`.
- **Breaking:** `MagazineIndex` no longer has the `furtherBackHint` label, and the `brandkit_kit_topics_further_back_hint` message is removed.
  - Migrate: delete the label and any override of that message.

### Fixed

- `LegalPage` shows the whole title of a legal document. It showed only the first half, so the terms page was headed "Terms of".
- Arabic: the privacy and FAQ page titles, the "opens in a new tab" note, the main navigation label, and the wording of five other messages.
- `hmziq-brand i18n` recognizes Chinese script, ignores full-width punctuation when it compares terms, and no longer compares the two halves of a split page title as separate terms.

## [0.3.3] - 2026-12-21

_Footer `legalAfter` slot forwarding, `doctor` / `init` fixes, and icon-based SVG logo packs._

### Added

- `assets/logos` and `scripts/assets/render-assets.ts` support icon-based SVG logo packs (`feat(logos)`).

### Changed

- `skills/brand-migrate/SKILL.md` updated for Bun 1.5+ workspaces, `bunfig.toml` lint/format/type config, strict i18n checks, and expanded verification steps.

### Fixed

- `@hmziqrs/brand-astro` `FooterShell` renders `legal` and `legalAfter` slots via `set:html` so links and markup are not HTML-escaped.
- `@hmziqrs/brand-astro` `SiteLayout` forwards `legal` (conditionally) and `legalAfter` slots to `SiteFooter`.
- `@hmziqrs/brand-check` `doctor` accepts `#brand/styles/` imports alongside `@hmziqrs/brand-core` in Astro stylesheets.
- `@hmziqrs/brand-check` `init` emits a plain `export default` object in generated `oxlint.config.mjs` instead of importing `defineConfig`.

## [0.3.2] - 2026-12-20

_Svelte 5.62 compatibility and Astro / SvelteKit upgrades._

### Fixed

- `@hmziqrs/brand-svelte` migrates deprecated `{@const}` tags to declaration tags with `$derived` and converts `use:` actions (`diagonal-hatch`, `carousel-content`) to `{@attach}`, clearing all Svelte 5.62 deprecation warnings under `svelte-check --fail-on-warnings`.
- Workspaces updated to `svelte` `^5.62.0`, `@sveltejs/kit` `^3.5.3`, `astro` `^7.5.2`, and `@astrojs/check` `^0.9.12`.

## [0.3.1] - 2026-12-20

_Restore the left-hand contents rail on legal documents._

### Fixed

- `LegalDocument` (Astro and Svelte) moves its contents rail back from the `end` slot to the `start` slot of `ReadingShell`, matching `FaqPage` and the `PostArticle` default, and drops the duplicate `mobile-end` disclosure.

## [0.3.0] - 2026-12-20

_Leaner kits, lazy syntax highlighting, built-in brand icons, and faster parallel checks._

### Added

- `@hmziqrs/brand-core/brand-icons` exports 41 built-in CC0 brand and chain SVG glyphs (`BrandIconGlyph`, `si*`) used across the kits.
- `@hmziqrs/brand-core/code-tokenize` adds a `"browser"` conditional export (`code-tokenize-browser`) and `loadCodeLanguage(lang)`: SSR highlights all 10 languages synchronously, while browser bundles load Shiki and each language grammar dynamically on demand.
- Every component and foundation page on the brand site has a Props section. Pieces with no props type in the roster say so.
- The Blocks wall and each block's frame show a Svelte preview under the Astro preview for every block that has both kits. Blocks with only an Astro twin show the Astro preview alone.
- The Blocks wall shows a Svelte preview for the Svelte-only app blocks (auth forms, shell, settings, details and collection pieces) and for the System overview template, in place of "Preview not available".
- The `DocsLayout` block shows its Astro preview on the Blocks wall and in its frame. It has no Svelte preview, because its Svelte twin needs SvelteKit routing.
- The old Storybook links for the seven tweakers (`/storybook/` story IDs) open their `/tools/` pages instead of `/docs/`.
- The `SiteFooter` block on the Footers page shows its six backdrops (dot, glyph, hatch, heat, material and voxel) as previews under the default footer, so the pages that moved into `backdrop` keep their visuals.
- The Introduction page has a Brand guide section that covers the icon set, email signature samples and custom components, with links to the pages that hold them.
- `Timeline variant="axis"` is the recipe for an experience or milestone rail (it replaces `ExperienceRail`). The Timeline page shows it in a demo.
- `Rail` (Astro and Svelte) is the one vertical link list, with `RailGroup` and `RailItem` for custom rows. `driver="route"` marks the current page with `aria-current="page"` and takes a `filter`; `driver="scrollspy"` marks the section in view with `aria-current="location"` and sets `data-slot="toc"` unless a slot is given; `driver="static"` shows the `current` the parent passes. Other props are `groups` (with `badge` and `collapsible`), `numbered` and `marker`, a gliding active stroke that follows the page direction. The drivers live in `@hmziqrs/brand-core/rail` (`bindRail`, `railSpy`, `placeRailMarker`, `railFind`, `railContains`). A change dispatches `brand:rail-change` with `{ id, label }`, which the Svelte `oncurrentchange` callback mirrors.
- `ReadingShell` (Astro and Svelte) is the shared reading grid for docs, articles and legal pages: an optional `start` column for a route rail (with a mobile menu button), the content column, and an optional `end` column for a contents rail, shown only when the shell is at least 60rem wide, with a `mobileEnd` (`mobile-end` slot) disclosure that holds the same contents below that width. It owns the print rules and keeps its rails out of the Pagefind index.
- `TabStrip` (Astro and Svelte) is the one tab strip. `variant="segmented"` draws a bordered group and `variant="line"` an underline under the current tab. `driver="panel"` switches panels (`role="tablist"` with `aria-selected`), `driver="route"` links between pages (`aria-current="page"`), and `driver="pressed"` makes a one-of-N choice (`aria-pressed`). An item's `count` renders as a `Tag`. Arrow keys move between tabs, Home and End jump to the ends, and under `dir="rtl"` the arrows swap. A change dispatches `brand:tab-strip-change` with `{ value }` (Svelte: `onvaluechange`, with `onValueChange` accepted as an alias). `@hmziqrs/brand-core/tab-strip` exports `bindTabStrip`, `tabStripKey` and `TAB_STRIP_CHANGE_EVENT`. The code block version switcher, the release notes kind tabs and the install block's package-manager switch use it.
- `TabStrip` items take an `icon`, a component (Svelte) or an Astro component, drawn before the label at `size-4` in every variant and driver. The icon is decorative (`aria-hidden`), so the tab's name is its label. The TabStrip page has an Icons demo.
- `CopyRow` (Astro and Svelte) is the one copy row. `kind` is `command` (a shell prompt), `url` (the address without `https://`, always left to right) or `text`; `size` is `card` or `control`; `width` is `fit` or `wide`; `copy` is `label`, `icon` or `none`. The button is `CopyButton`, which still dispatches `brand:copied`; Svelte takes `oncopied` and Astro listens for `brand:copied` on the row. The labels come from the brand messages, and `labels.copy` overrides one instance.
- `Chip` (Astro and Svelte) is a pressed pill: `pressed` sets `aria-pressed`, `tone` adds a marker dot, `count` adds a `Tag`, and `href` renders a link instead of a button. `TopicChips` is a row of them.
- `Tag` takes `variant` (`soft`, the default, `solid` or `outline`) beside `tone`, for status pills and changelog kinds. `KIND_TONE` and `statusTone(status)` in `@hmziqrs/brand-core/changelog` give the tone for a changelog kind or a status word.
- `BrandIcon` takes `platform` (a platform id such as `github`, `rss`, `mail` or `link`) and draws that platform's logo, its line icon or its name, with `data-platform` and `data-kind` set. It replaces `SocialIcon`.
- `@hmziqrs/brand-core/interactive` exports `claimHotkey`, `isInteractive`, `isEditableTarget`, `pageStep` and `isIslandOwned`, the keyboard helpers both kits share.
- `@hmziqrs/brand-core/turnstile` exports `readTurnstileApi()`, which the Astro and Svelte `Turnstile`, `ContactForm` and `NewsletterForm` use to reach the widget.
- `@hmziqrs/brand-svelte/site` (its own `./site` export) exports `setBrandSite()` and `brandSite()`, the site config that Svelte blocks read.
- `Rail` titled groups with `collapsible` fold behind a disclosure heading: the heading is a button with `aria-expanded` and `aria-controls`, groups start open, and `persistKey` stores the folded group titles in localStorage. `DocsSidebar` sets the key, and the group that holds the current page opens on load.
- `hmziq-brand find "<need>"` prints the primitive and driver for a UI need, `hmziq-brand show` prints a component's docs page as markdown, and `hmziq-brand families` lists the component families with their drivers and docs URLs.
- Component pages always show a Recipes and an Invariants section; a page with none recorded says so in one line. `check:docs` fails when a page section has no demo file, and a family variant no longer repeats as a separate IconTile section on the icon page.
- `@hmziqrs/brand-check` gets three source rules: `primitive-copy` flags a hand-written copy of a primitive's markup (the Rail signature so far), `wrapper` flags a component whose only job is to preset another component's prop, and `grey-surface` flags a grey fill on a card.
- `kit-shadow` in `@hmziqrs/brand-check` also reads a `families.json` file: a local copy of a family's primitive (for example `Tag` or `Rail`) is flagged the same way as a copy of a roster piece.
- `DocsSearch` (Astro) bubbles a `brand:docs-search` CustomEvent with `{ query }` from its root when it opens and when a result is chosen, the Astro counterpart of the Svelte `onsearch` callback.
- `TrendChart` in the Astro kit (`ProductVisuals` in the roster): the trend line chart with a solid line for this period, a dashed previous-period line, and a hover and keyboard tooltip. Same markup, props and layout as the Svelte component, and it re-lays out to the measured width. `TrendChartProps` is exported from `@hmziqrs/brand-core/props`.
- `mode: "preview"` on `ContactConfig` and `Newsletter` for the Astro and Svelte `ContactForm` and `NewsletterForm`: validation runs as usual, no request is sent and Turnstile is skipped. After a short pending state the form shows its success state. The docs form demos use it.
- Translations: every brand component renders its text from Paraglide message packs shipped in `@hmziqrs/brand-core/messages/<pack>/{locale}.json` (packs `common`, `kit`, `app`, `auth`, `comments`, `notifications`, `command`, `questionnaire`, `donate`, `live`, `cv`, `pricing`), in English and Arabic. Keys are `brandkit_<pack>_<name>`; a project overrides any of them in `messages/brand/{locale}.json`. The Arabic packs still need a native review.
- A `labels` prop on every component with text, to override its words per instance (`SidebarLabels`, `ComboboxLabels`, `ConsentLabels` and the other label types are exported).
- `brandI18n()` in `@hmziqrs/brand-core/vite`: wires the Paraglide Vite plugin with `outputStructure: "message-modules"`, the `$paraglide` alias, a check of `project.inlang/settings.json` (pack order, plugin version) and `brandSources()` (pass `sources: false` to opt out). The Astro integration calls it by default (`i18n: "auto"`, or `false` to opt out).
- `brandSources()` in `@hmziqrs/brand-core/vite`: writes `brand-sources.css` with an `@source` per kit file the app imports, and warns about kit files its CSS does not cover.
- `@hmziqrs/brand-core/i18n/packs`, `/i18n/locale` (`textDirection`, `endonym`, `matchLocale`), `/i18n/format` (`formatNumber`, `formatDate`, `formatRelativeTime`, `formatBytes`, `formatList`, `compareText`, `foldForSearch` with Arabic folding, `isolate`, and Western digits pinned for Arabic by default through `setNumberingSystem`), `/i18n/plural` (`pluralTemplates`, `pickPlural` for client scripts) and `/i18n/routing` (`localizedPath`, `localizedUrl`, `localizedAlternates` with hreflang, x-default and a self-canonical per locale, `localizedSitemap`, `suggestLocale`, `localeFromPath`, `stripLocale`).
- App setup for localized sites. Svelte: `createI18nHandle` (sets `<html lang dir>` through `%lang%`/`%dir%`), `createLocalizedReroute`, `localizeHref`, `localizedLink` (href plus `data-sveltekit-reload` across locales), `createLocaleSuggest`, `LocaleSuggest`, `brandDirection`, `brandLocale()` and `setBrandLocale()`. Astro: `createI18nMiddleware` (`@hmziqrs/brand-astro/i18n/middleware`). Both kits: `LocaleSwitcher` and `LocalizedHead`. The Svelte and Astro starters serve `/ar`.
- `hmziq-brand i18n` in `@hmziqrs/brand-check` (and `checkI18n()`): checks a project's catalog against the brand packs (pathPattern order, plugin v4, base-locale completeness, missing translations, placeholder and plural parity per variant, overrides of removed keys, `brandkit_*` keys outside `messages/brand/`, region locales brand does not ship, untranslated text, one translation per short term, Arabic punctuation, stale compiled output by content hash). It never writes a file.
- Source rules in `@hmziqrs/brand-check`: `literal-text`, `rtl` (physical direction classes), `intl` (`en-US` and locale-less `Intl`/`toLocale*`), `messages` (barrel and client-script message imports, module-scope calls), `locale-links` (hand-built locale prefixes), `kit-shadow` (local copies of kit primitives) and `sources` (kit files not covered by `@source`). The kit runs the i18n rules on itself in `bun run lint`. `radius-nesting` joins the `hmziq` profile and `hmziq-brand init`: a nested role radius must equal the outer radius minus the container's uniform inset (`rounded-control p-1` → `rounded-control-inner`, `rounded-card`/`rounded-overlay p-1` → `rounded-overlay-inner`, `p-2` → `rounded-card-inner`).
- Storybook locale toolbar (English LTR, Arabic RTL) in the Svelte kit.
- New primitives in both kits: `Banner` (card or bar, floating or inline, icon/title/body/panel/actions, optional dismiss, fade-only motion, `persist` across reloads and tabs, any `data-banner-dismiss` element closes it; core helpers in `@hmziqrs/brand-core/banner`), `Announcement` (the NavBar strip on its own, remembered per `id`), `SectionBlock`, `HeroShell`, `FooterShell` with `FooterBrand` and `FooterBottom`, `Timeline`, `ListRow`, `WindowChrome`, `CommentList`, `CommentComposer`, `ChannelCard`, `CtaPanel`, `PagerLink` and `NumberedHeading`.
- Svelte app primitives: `FieldRow`, `SettingsBlock`, `SettingsFooter`, `FormFooter`, `InlineConfirm`, `SegmentedMeter`, `IconButton` (required label), `Toaster` with `notify.success/error/info/promise`, `AuthField` and `AuthDivider`.
- `ConsentBanner` `mode="notice"` (one acknowledge button that stores every kind as allowed), `icon` and `actions` slots/snippets, `placement`, and reopening with `openConsent(key)` from `@hmziqrs/brand-core/consent`.
- Props and slots: `Notice` actions; `CommentThread` `composer` (false renders a read-only thread); `FileDrop` icon; `CommandPalette` and `DocsSearch` `hotkey` (`false` turns off Cmd/Ctrl+K); `NavBar` (Svelte) start, end and menu snippets; `PricingTier.href` and a per-tier action (Svelte snippet; Astro function as the default slot of `PricingCard`, `PricingCompare` and `PricingPage`); Astro `FaqSection` answer as a function default slot, matching the Svelte `answer` snippet; `PricingPage` actions and after, with optional compare and faq; `AboutPage` lede, note, actions, back, after and `cta`; `PostArticle` `cta`, `relatedContent` and ShareBar props on `share`; `AboutEssay` `workHref`, `labels.authorOn` and linked stack items; `ProductHero` heading and lede overrides; `GlassBand` `headingLevel` and `width`; `PageIntro` actions (Svelte); `NewsletterBand` `newsletter`; Svelte `SiteLayout` `footerContent` and `headContent`; `TopicChips` `itemText`; Astro `Combobox` `options`, `placeholder`, `searchPlaceholder` and `empty`; `family`, `size`, `legalAfter` and `end` on the art footers and `SiteFooter`; `labels` on `SiteFooter` (followRss), `ReleaseLoop`, `MetricTrend` and `PersonCard` (socialOn); `readable` on `NotificationList`; `name` on `SortMenu` and `CollectionToolbar`; `scope` on `BulkActionBar`; `breakpoint` on `RecordSheet`; `wide` width on `AppPage`; `EmptyState` `art="none"`; `ConfirmAction` `returnFocus`; `RecordSheet` `successMessage`; app callbacks `NoResults onClear`, `FilterChip onApply/onRemove`, `SortMenu onSort`, `TablePagination onPage/onPageSize`, `SortableHead onSort`.
- Svelte `Alert` variants `primary`, `secondary`, `info`, `success`, `warning` and `error`, matching Astro; Svelte `Button` variants `foreground`, `info`, `success` and `warning`; Astro `Button` variant `destructive`.
- `recipes.container` (`narrow`, `default`, `wide`) in `@hmziqrs/brand-core/recipes`, used by Container, AppPage, NavBar, PostHeader, CryptoDonate.
- `bg-scrim` for overlays; a palette may set `--scrim` (default 50% black).
- `setBrandCn()` in both kits configures the brand text, radius and shadow roles for `cn`.
- `splitAccent(title, accent)` in `@hmziqrs/brand-core/accent`, `searchScore(fields, query, locale)` in `@hmziqrs/brand-core/command-score` and `BRAND_EVENTS` in `@hmziqrs/brand-core/events` (which Astro DOM event pairs with which Svelte callback; Astro `CopyButton` dispatches `brand:copied`, `ConsentBanner` `brand:consent-save`, `CatalogSection` `catalog-pick`).
- `@hmziqrs/brand-svelte` exports `./ui/*`, `./styles/sources.css`, `./styles/variants.css`, `LiveBentoCard`, `MaterialText`, `ConsentKind` and `ConsentLabels`; `@hmziqrs/brand-core/sources.css` covers core class modules.
- `system.css` mirrors directional icons under `dir="rtl"` (lucide arrows, chevrons, panels, undo/redo, reply, log-in/out, and the `cn-rtl-flip` class); opt out with `data-mirror="false"`. Arabic text is never letter-spaced.
- Noto Sans Arabic (`@fontsource-variable/noto-sans-arabic`, Arabic subset only) in both kits: the Astro kit's `fonts.css` loads it, the Svelte starter imports it, and the sans, mono and Doto stacks fall back to it for Arabic glyphs.
- ContactPage, AboutPage, FaqDocument and Toaster in the roster, with stories, gallery anchors and markup fixtures.
- Svelte `Button` accepts `primary` and `error` as aliases of `default` and `destructive`, as the Astro kit does; `IconButton` is exported from the Svelte barrel.
- `CommentList` renders each comment through a custom item (Svelte `item` snippet, Astro default-slot function); `CommentThread` `composer` accepts a snippet (Svelte) or a `composer` slot (Astro); `CommentPost` type in the core props.
- `AppShell` `width` (`default`, `narrow`, `wide`) so the top layout matches `AppPage`.
- Svelte `SiteFooter` `legal` accepts a snippet, and Svelte `SiteLayout` forwards a `legal` snippet, matching Astro's `legal` slot.
- The shared props types declare every callback (`ConsentBannerProps.onsave`, `ThemeToggleProps.onchange`, `NotificationListProps.onread`, `FileDropProps.onfiles`/`onremove`, `CatalogCardProps.onpick`, `CopyButtonProps.oncopied`, `CommentThreadProps.onpost`), `BRAND_EVENTS` pairs each with its Astro DOM event and detail, and the Astro `ThemeToggle` dispatches `theme-toggle` with `{ dark }`.
- `hmziq-brand init` adds an `i18n` scope when the project has `project.inlang/settings.json` (`messages`, `locale-links` and `intl` as errors, `rtl` and `literal-text` as warnings), and `hmziq-brand i18n` accepts the brand fonts and each locale's endonym as untranslated-safe.
- `firebaseAnalyticsEnabled` and `firebaseAnalyticsCode` in `@hmziqrs/brand-core/firebase-analytics`: opt-in Firebase Analytics for read-only sites and Storybooks. The script loads Firebase app and analytics from gstatic after idle, disables automatic page views and logs `page_view` on load and history changes. Production builds run it by default and dev stays off unless `PUBLIC_ANALYTICS=true`; `PUBLIC_ANALYTICS=false` turns it off in a production build. The brand site uses it for every page, the Svelte Storybook uses it in the manager frame, and both use the `hmziq-brand` Firebase project.
- The brand site adds Privacy Policy and Terms of Service pages in the footer's Small print column. They use the shared `LegalDocument` block and message labels, and cover the site's Firebase Analytics use, lack of accounts or newsletter, and GitHub/email contact.
- Svelte `Input`, `Textarea`, `Label` and `FieldLabel` take a `size` prop (`sm`, `default`, `lg`), the same axis the Astro kit has, and render `data-size` on their root.
- Svelte `Checkbox` takes `size` and `variant` (the Astro kit's colour axis), and renders `data-size` and `data-variant`.
- Svelte `Avatar` takes `variant` (`default`, `primary`, `secondary`, `info`, `success`, `warning`, `error`), the Astro kit's colour axis, with the same `after:border-*` ring classes in both kits.
- Svelte `Combobox` takes `size` (the trigger uses the Button sizes), and Svelte `InputOtp` takes `size` and renders `data-size` on its input, where bits-ui forwards its rest props.
- Svelte `Slider` takes `variant` (the Astro kit's colour axis), default `default`, with the same thumb and range classes in both kits.
- Astro `TabsList` takes `variant` (`default` or `line`) and renders `data-variant`, with the same classes as the Svelte `TabsList`.
- `CodeBlockProps` documents `lang` (the syntax language, default `text`) and `files` (`CodeBlockFile[]`, for file tabs), and `CodeBlockFile` is exported from `@hmziqrs/brand-core/props`. Both kits already accepted these props.
- `localizedHrefFor(locale, routing, docPages)` in `@hmziqrs/brand-core/i18n/routing` localizes a link for a locale and falls back to the base locale for a `/docs/<slug>` page that the locale lacks. The Astro starter's `locale-href` helper is replaced by it.
- `localizeMarkdownLinks(value, localize)` in `@hmziqrs/brand-core/i18n/routing` rewrites the root-relative links inside markdown text, including nested arrays and objects, so page data written in English links to the locale's pages.

### Changed

- **Breaking:** Removed `simple-icons` from the runtime `dependencies` of `@hmziqrs/brand-core`, `@hmziqrs/brand-astro`, and `@hmziqrs/brand-svelte` (replaced internally by `@hmziqrs/brand-core/brand-icons`).
  - Migrate: import built-in glyphs from `@hmziqrs/brand-core/brand-icons`, or run `bun add simple-icons` in your app if you import extra logos directly from `simple-icons`.
- **Breaking (Svelte only):** Removed `@fontsource-variable/onest`, `@fontsource-variable/jetbrains-mono`, and `@fontsource-variable/noto-sans-arabic` from `@hmziqrs/brand-svelte` runtime `dependencies` (only `@fontsource/doto` remains bundled).
  - Migrate: add whichever `@fontsource-variable/*` packages your SvelteKit app imports directly to your app's `package.json`.
- `INGOT_FLAT_MAX` lowered from `24` to `20` in `@hmziqrs/brand-core/logo`: ingot `Mark` tiles render textured above `20px` (centered `cover` at `<= 24px`, `ingotTone` fallback background, `textShadow` at all sizes) and flat at `<= 20px`. `FooterFamily` bumps its marks from `20` to `24`.
- `SiteFooter` `family` accepts `boolean | FooterFamilyProps` in both kits, forwarding object overrides to `FooterFamily`.
- `DocsSearch` trigger renders as a `size-9` square icon button on narrow screens and expands to label + shortcut from `sm:`.
- `CodeBlock` (Astro and Svelte) drops the redundant `data-code` attribute and sets `[tab-size:2]` on `<pre data-slot="code-panel">`, and Svelte `CodeBlock`/`CodeLines` load Shiki language grammars lazily in the browser.
- `assets/logos/exports/` trimmed to `hmziq` only; `bun run render-assets --name ... --symbol ... --out ...` generates packs on demand for other sites (inheriting roster `material` when matched).
- `@hmziqrs/brand-textures` re-encoded all 88 WebP shader posters (`q75` at 960px, `q72` at 480px, `effort: 6`), cutting texture payload from 8.22 MB to 5.80 MB (-29.5%).
- `brand-core`, `brand-astro`, and `brand-check` build with `tsdown` and gate sourcemaps on `SOURCEMAP=1`; `brand-svelte` strips `*.test.*`/`*.spec.*` files from `dist/`.
- Repo verification runs in parallel waves (`scripts/check-all.ts`, `scripts/test-all.ts`, `scripts/sync-kits.ts`), and `apps/site` splits template previews per template and lazy-loads block category previews via `/frame/` iframes.
- `LegalDocument` moves its contents from the start column to the end column: a sticky rail from 60rem, with the same list inline above the body below that width (the `mobileEnd` slot). `PostArticle` gains a `contentsSide` prop (`"left"` by default, or `"right"`). With `"right"` its contents move to the end column, the start column stays reserved and empty, and the `aside` slot sits below the contents.
- `hmziq-brand init` appends only the hmziq-brand rules that an existing `AGENTS.md` lacks, without `--force`, and a second run changes nothing. `--force` still overwrites the other files init writes.
- `FilterChip`'s trigger composes the `Chip` recipe (`chip` from `@hmziqrs/brand-core/recipes`), and `@hmziqrs/brand-check` `primitive-copy` flags a `Badge` import from outside `ui/` or `starwind/`; use `Tag`.
- Docs component pages whose primitive is exported by a kit now show an `Import:` line in their Markdown twin (`/docs/components/<slug>.md`) and in `llms-full.txt`. Pages without a family use their first piece, so `button.md` gets the Astro import.
- **Breaking (Astro only):** `DocsSearch` puts `class` and other attributes on the trigger button, as the Svelte kit does, instead of on the wrapping `div`.
  - Migrate: to style the wrapper, put `DocsSearch` in your own element and set the class there.
- `DocsSidebar`, `PostContents` (every variant) and the FAQ topic rail render `Rail`. The docs right rail's links carry `data-slot="toc"`, so clicks there now send `toc_click`, and that count rises on docs pages.
- The Svelte overlay roots (`DropdownMenu`, `ContextMenu`, `Menubar`, `NavigationMenu`, `Popover`, `Tooltip`, `HoverCard`, `Select`, `ScrollArea` and `Slider`) pass `dir` to their bits-ui root. It follows the direction of the element the component sits in (the helpers are in `$brand/direction.svelte.ts`), so a region inside an RTL page gets RTL menus without a prop; an explicit `dir` prop still wins.
- `DragWindow` moves with the arrow keys in both kits: 8 px per press, 40 px with Shift, and Home resets the position. Its handle, role and help text come from new messages (`brandkit_kit_drag_window_handle`, `brandkit_kit_drag_window_role`, `brandkit_kit_drag_window_help`) and can be set per instance with `labels.handle`, `labels.role` and `labels.help`.
- `MaterialText` `align` accepts `start` and `end` as well as `left`, `center` and `right`, and defaults to `start` in both kits and `materialTextDefaults`. It follows the writing direction, so under `dir="rtl"` it aligns to the right without a prop. Pass `align: "left"` to keep the old left edge.
- `InputOtp` slots carry the same classes in both kits except the size selector. Svelte slots use `group-has-[[data-slot=input-otp][data-size=…]]/input-otp:`, because bits-ui puts `data-size` on its inner `input`, a descendant of the group root. Astro slots keep `group-data-[size=…]/input-otp:`, because the Astro root is the element that carries `data-size`. Measured slot sizes are 32, 36 and 44 px for `sm`, `default` and `lg` in both kits (`size-8`, `size-9`, `size-11`). The markup fixture does not pin the slot selector: it renders raw slot children, and its `expect` list is shared by both kits.
- `DocsReference`, `PostArticle`, `LegalDocument` and `FaqPage` now compose the shared `ReadingShell`, like `DocsLayout`. In print their rails (route menu, contents, aside) are hidden, and Pagefind indexes the article body only: the rails carry `data-pagefind-ignore`. The end rail shows only when the shell is at least 60rem wide, so the article never shrinks to a sliver in a narrow frame. `DocsLayout` gets the same rule.
- Astro `Field`, `InputGroup`, `TabsTrigger` and `NewsletterForm` take the Svelte kit classes, so the same props render the same classes. Astro `Field` takes `orientation` (default `vertical`) and renders `data-orientation`, and its root turns `text-destructive` when `data-invalid="true"`. `InputGroup` styles its error state with `aria-invalid`. `NewsletterForm` inputs use the Svelte heights (`h-9` inline, `h-10` stacked) and no size axis. The Astro checkbox indicator is one size (`size-4` check) at every checkbox size. `Checkbox` and `Label` put `data-slot` before the spread so callers can override it.
- **Breaking:** `FieldError` (Astro) takes `errors` (`{ message }[]`) and its children, and no longer takes `match` or `messageSource`.
  - Migrate: pass the message as children, or pass `errors` instead of `match` or `messageSource`.
- **Breaking:** Astro primitive sizes now use the Svelte names and defaults. The Astro `md` size is `default`, and no Astro value is kept as an alias.
  - Migrate: `Button` `size="md"` → `"default"`; new sizes `"xs"` and `"icon-xs"`. `Avatar` `md` → `default`. `Card` `md` → `default`. `Switch` `md` → `default`; `lg` is removed (Svelte has `sm` and `default`) and the `padding` prop is removed.
  - Migrate: Astro-only size axes with no Svelte counterpart (`Input`, `Textarea`, `Label`, `Checkbox`, `Combobox`, `Field`, `InputOtp`, `AlertDialog`) rename `md` → `default`. `InputOtp` CSS selectors use `data-size="default"`.
- Astro `Button`, `Avatar`, `Card`, `Switch`, `Badge` and `Alert` take their class strings from the Svelte kit, so the rendered size, text and border match for the same props. `Avatar` renders `data-size` and `Switch` renders `data-size` and the Svelte `switch-thumb` slot.
- Astro `AlertDialog` action and cancel sizes add `xs` and `icon-xs` to match the Svelte `Button` sizes.
- Astro `AlertDialog` action and cancel variant `error` is renamed `destructive`. The action passes its variant straight to `Button`, so `default` is now the `Button` default (primary fill), as in Svelte, instead of the foreground fill.
- Astro `Avatar` fallback and image take the Svelte classes (grey filled circle, round clipped image).
- Astro `AlertDialog` action and cancel with `asChild` render the `Button` classes, so the same props give the same classes in both branches. `alertDialogActionAsChild` and `alertDialogCancelAsChild` are removed; use `button` from `starwind/button/variants`.
- Astro `InputGroupButton` sizes are `xs`, `sm`, `icon-xs` and `icon-sm` with the Svelte classes, and the default is `xs` (was `sm`). It no longer passes `size` to `Button`, as in Svelte.
- `Progress` has the same `variant` axis in both kits: `default` and `primary` fill `bg-primary`, then `secondary`, `info`, `success`, `warning` and `error`. Svelte `Progress` gains `variant` and renders `data-variant`. Astro `Progress` drops the `foreground` default fill and the `indeterminate` value of `variant` (indeterminate is now a state).
- Astro `Table` head, cell and row take the Svelte classes: header text is `text-foreground`, and cells no longer shift their checkboxes.
- **Breaking:** Astro `Badge` renders the same element, `data-slot` and variants as the Svelte `ui/badge`: `default` (orange), `secondary`, `destructive`, `outline`, `ghost` and `link`. Its `tone`, `appearance`, `size` and `uppercase` props and its `primary`, `info`, `success`, `warning` and `error` variants are removed, and the starwind barrel exports the variant table as `BadgeVariants.badgeVariants` instead of `BadgeVariants.badge`.
  - Migrate: use `Tag` with `tone` and `variant` (`soft`, `solid` or `outline`) for status pills, and read `BadgeVariants.badgeVariants` where `BadgeVariants.badge` was used.
- **Breaking:** `SiteFooter` no longer renders a newsletter form and `SiteFooterProps.newsletter` is removed.
  - Migrate: use `NewsletterBand` or a dedicated `/newsletter/` page, and remove `newsletter` props from `SiteFooter` call sites.
- `cn()` in both kits now merges the brand radius and shadow roles by default, so passing `rounded-card-inner`, `rounded-chip`, `rounded-overlay-inner` or `shadow-overlay` replaces the base role instead of silently keeping it. `ProductHero` and `BrandHero` treat `lede` as optional and omit empty paragraph markup, `NewsletterBand` no longer auto-fills its lede from the newsletter note, and `SiteFooter` keeps an explicit `note` or `rss` follow line without rendering a form.
- Radius roles now cover every nested surface: `--radius-chip` (`4px`) for standalone keycaps and thumbnails, `--radius-card-inner` (`6px`) and `--radius-overlay-inner` (`10px`), while `--radius-control-inner` floors at `0px`. Dropdowns, context menus, menubar, command palette, select/combobox, navigation, locale switcher, input groups, sidebar cards, code blocks, release tabs and segmented controls across both kits, stories, templates, starter galleries and the site now step down by their inset.
- **Breaking:** brand components need Paraglide JS (`@inlang/paraglide-js` 2.23 or later, or 3.x) and an inlang project that lists the brand packs.
  - Migrate: add `project.inlang/settings.json` with the brand pack paths first, then `./messages/brand/{locale}.json`, then the project's own files; add `brandI18n()` to `vite.config.ts` (Svelte; the Astro integration does it) and the `$paraglide/*` path to `tsconfig.json`. The starters show the full setup, and `hmziq-brand i18n` checks it.
- **Breaking:** `site.strings`, `KitStrings` and `brandStrings()` no longer change any text: components read brand messages and `labels` instead. They are still accepted until 0.4.
  - Migrate: move each override from `site.strings` to the matching `brandkit_*` key in `messages/brand/{locale}.json` (or a `labels` prop on the instance), then remove `strings` from `defineSite()`.
- **Breaking:** registry components import messages, ui items are `registry:ui`, the utils file is `brand-utils.ts` (`$brand/brand-utils`, `#brand/brand-utils.ts`) so it no longer collides with shadcn's `lib/utils.ts`, and the sidebar's `is-mobile` hook is its own item.
  - Migrate: copy registry components again, or rename `src/lib/utils.ts` to `brand-utils.ts` and update its imports.
- **Breaking:** `@solana/web3.js`, `@solana/spl-token`, `buffer`, `uqr`, `three`, `vaul-svelte`, `paneforge` and `embla-carousel-svelte` are optional peers of `@hmziqrs/brand-svelte` (`uqr` and `three` of `@hmziqrs/brand-core` too). The barrel builds without them: `Scene` shows its fallback until `three` is installed. `shiki` stays a dependency because `CodeBlock` highlights during SSR; `svelte-sonner` and `mode-watcher` stay because `Toaster` is in the barrel.
  - Migrate: `bun add @solana/web3.js @solana/spl-token buffer uqr` for CryptoDonate, `three` for scenes, `vaul-svelte` for `ui/drawer`, `paneforge` for `ui/resizable`, `embla-carousel-svelte` for `ui/carousel`. `qrPath(data)` is `qrPath(data, await loadQrEncoder())`.
- **Breaking:** Astro `Button` and `ButtonLink` `variant="default"` is the orange primary look, matching Svelte.
  - Migrate: pass `variant="foreground"` for the old default look. `primary` and `error` still work as aliases of `default` and `destructive`.
- **Breaking:** `slug()` keeps Unicode letters and digits, so Arabic headings get Arabic anchors; it folds only Latin accents. Legal section ids fall back to `section-N` for empty or duplicate slugs.
  - Migrate: pass explicit ids where you link to a non-ASCII heading anchor.
- **Breaking:** `ReleaseDesk`, `ReleaseTimelinePage` and `ReleaseFilters` take the sentinel `kind="all"` (`ALL_KINDS` from `@hmziqrs/brand-core/changelog`) instead of the translated label, and `narrowReleases` takes `ALL_KINDS` instead of `"All"`.
  - Migrate: pass `kind="all"` (or `ALL_KINDS`) instead of `kind="All"`.
- **Breaking:** `renderEmailShell` requires `strings: { reason(siteName), unsubscribe }`, and `emailShellStrings` is gone.
  - Migrate: pass translated strings from your messages.
- **Breaking:** `mountShaderMaterial(root, options)` (`@hmziqrs/brand-core/shaders/mount`) requires `labels`.
  - Migrate: pass `ShaderMountLabels`, or render `ShaderMaterial`, which passes its messages.
- **Breaking:** `ErrorState` no longer reloads the page when the browser comes back online.
  - Migrate: pass `reloadOnline`, or handle `onRetry`/`retry`.
- **Breaking:** `FaqDocument` answers start closed; `open` takes a boolean or entry ids.
  - Migrate: pass `open` (all) or `open={[firstId]}` to keep answers open.
- **Breaking:** `NotificationList` shows "Mark all as read" only with `readable` (Svelte also with `onread`), and rows without `href` are no longer links to `#`.
  - Migrate: pass `readable`.
- **Breaking:** auth inputs get generated ids instead of the fixed `email` and `password` ids.
  - Migrate: select them by `name` or `data-slot`, not `#email`/`#password`.
- **Breaking:** hero roots are `<section>` elements built on `HeroShell`, and `BrandHero`/`ProductHero` set `data-align="start"` where they set `"left"` (the `align="left"` prop still works).
  - Migrate: update CSS that targets `[data-align="left"]`.
- **Breaking:** `Alert` has `role="alert"` only for `destructive` and `error`, and `role="status"` otherwise, in both kits.
  - Migrate: query alerts by `data-slot="alert"` or by role `status` for the calm variants.
- Date, number, list, plural and relative-time formatting takes the page locale everywhere (`MetricTrend`, `TrendChart`, `Calendar`, `RollingNumber`, `LiveNumber`, `UsageMeter`, newsletter wait times and more). `formatDate` and `relativeDate` take a `locale` option (English stays the default); `relativeDate` says "Now" instead of "Just now"; file sizes use `formatBytes`; `faqCount` takes its words as a parameter; `walletError`, `qrLabel` and `sendSteps` take optional word objects. Calendar day labels no longer add English ordinals.
- RTL: about 460 physical classes across both kits are logical (`ms`/`me`, `ps`/`pe`, `start`/`end`, `border-s`/`e`, `rounded-s`/`e`, `text-start`/`end`) or keyed on `data-side`; masks, scrims and directed gradients flip; arrow keys follow reading direction in TabStrip, Questionnaire and the carousel (Embla gets `direction: "rtl"`); code, commands and URLs render LTR; names and versions are isolated with `<bdi>`. The sheet and sidebar `side` prop is unchanged.
- Floating overlays (dialog, alert-dialog, popover, dropdown-menu, select, tooltip, hover-card, context-menu, menubar, navigation-menu, combobox) fade only; sheets and drawers keep their edge slide. The `motion` rule enforces it.
- The kit's own shadcn-svelte `ui` and Astro Starwind components pass the colour and scale-name rules: radii and shadows use role tokens and overlays use `bg-scrim`. Items inside `p-1` containers use `rounded-control-inner`, and colour-mix hovers are `/80` of the theme colour.
- Composites are built on the new primitives: `ConsentBanner` on `Banner` (its props, `data-slot` and stored choices are unchanged); the NavBar announcement on `Announcement` (stored dismissals from earlier versions reset once); sections on `SectionBlock`; heroes on `HeroShell`; art footers and `SiteFooter` on `FooterShell`; PostContents, FaqPage topics and LegalDocument contents on `Rail`; ReleaseTimeline on `Timeline`; Terminal, Product and Drag windows on `WindowChrome`; CommandPalette, FileDrop, CatalogCard and PersonCard rows on `ListRow`; `CommentThread` on `CommentList` and `CommentComposer`; ContactPage and ContactChannels on `ChannelCard`; FaqPage, AboutPage and PostArticle closing cards on `CtaPanel`; NotFoundPage links on `PagerLink`; legal, FAQ and list numbers on `NumberedHeading` (still zero-padded, now locale-formatted); `UsageMeter` on `SegmentedMeter`; `AppPageHeader` tabs on `TabStrip`; `SettingRow`, `AuthField` and `ConfirmAction` on `FieldRow`; `EmptyState` on `ui/empty`.
- **Breaking:** Svelte `NavBar` collapses to the phone menu below `lg` (was `md`), matching Astro, and honours `size` (`"default"` or `"wide"`) in both kits.
  - Migrate: nothing to do; check 768 to 1023px layouts.
- CommandPalette items with `href` are links in both kits and Enter follows them; CommandPalette and DocsSearch fuzzy-match over Arabic- and Latin-folded text.
- `ThemeToggle` names its action by state when `toLight`/`toDark` (or the matching labels) are given; the Astro toggle keeps `aria-label` and `aria-pressed` in sync.
- `RichText` and `RichBlocks` open only external links in a new tab.
- `DocsSearch` has no outer margin and shows below `md`; LegalDocument shows its updated date with a note and, below 60rem, its contents as an inline disclosure; `LegalDocument` `id` and FaqPage closing-card links are optional.
- `SurfaceBento` renders every surface and places tiles by count; `CatalogSection` and `NewsletterBand` headings get per-instance ids.
- Every shared piece spreads extra attributes onto its root and sets a `data-slot` in both kits (Spinner, IconButton, UsageMeter, ButtonLink, CopyButton, InlineCode and others gained them); composites carry inner `data-slot`s. `check:parity` enforces it, with an exemption list for head-only and provider pieces.
- `brand contrast` reads `palette.css`, `system.css` and `kit.css` from the same `@hmziqrs/brand-core` it measures with.
- `hmziq-brand check` skips a folder whose own `.gitignore` ignores everything (such as Paraglide's output) when the project is not a git repository.
- Static projects from `new-project` keep the i18n handle and prerender every locale (Svelte prerender entries; Astro i18n fallback routing with `fallbackType: "rewrite"`).
- Astro `Input`, `Textarea`, `Label`, `FieldLabel` and `FieldDescription` default classes match the Svelte kit: input is `h-9` with `text-base` (was `h-11`), label and field label are `text-sm` (was `text-base`). Astro inputs style errors with `aria-invalid`, as Svelte does; the `data-error-visible` styling is gone.
- Astro `Checkbox` checked fill defaults to `primary` (was foreground), its default size is `size-4` (was `size-5`), and its label stays on one line.
- Astro `Combobox` and `InputOtp` default classes match Svelte: the InputOtp root and slots drop the Astro-only spacing and sizing, and the InputOtp slot sizes follow the size through the selector described under Changed.
- Astro `Slider` default thumb and range are `primary` (were foreground and outline), matching Svelte; the `error` variant uses `destructive`.
- Astro combobox value and placeholder are no longer dimmed: they use Svelte's `truncate` span, so the trigger text reads the same in both kits. The Select pair has no Astro twin in this repo, so this is the only placeholder change.
- Release notes: the kind labels render `Tag` (`data-slot="tag"`) in both kits instead of `KindTag` (`data-slot="kind-tag"`). Nothing in the kit or the site targets `data-slot="kind-tag"`. The kind tabs of the default `ReleaseNotes` variant take the `TabStrip` segmented look (one tab look per family) instead of the old pill tabs.
- NavBar collapses by its own width, not the viewport, so it fits docs previews, sidebars and other narrow panels. The root is a container: the desktop menu shows from 64rem of NavBar width (`@5xl`), the GitHub and Get started buttons from 40rem, and a full-width bar switches at the same widths as before.
- `EmptyState` is one empty state in both kits, in `blocks/site`. `size="inline"` draws the one-line note (a brand marker and the text) and `size="block"` (the default) the page-size block with icon, title, description and actions. The Astro kit gets `EmptyState` too. `NoResults` still renders it with its messages.
- `Skeleton` takes `shape` (`text`, `table`, `stats`, `details` or `table-rows`) with the matching `lines`, `rows`, `columns` or `count`, so the shaped skeletons are one component. `SkeletonSettings` keeps its own two-column layout. The shapes are Svelte only; the Astro `Skeleton` stays the bare block.
- The Astro changelog endpoint switcher in the boilerplate is a pressed `TabStrip` (driver `pressed`) instead of a hand-rolled tablist, so the kit has one tab-strip driver for it. Its hover and spot behaviour is unchanged.

### Deprecated

- `site.strings`, `KitStrings` and `brandStrings()`: no component reads them any more. Put text overrides in `messages/brand/{locale}.json`. They are removed in 0.4.
- `onCopied` on CopyButton (use `oncopied`). The old name works until 0.4.
- Astro `Sidebar` `labels.mobileDescription` (use `labels.description`).
- Svelte `UsageMeter` is a deprecated alias of `SegmentedMeter` with the `usage-meter` slot preset. The export still works.
  - Migrate: use `<SegmentedMeter data-slot="usage-meter" …>` with the same props. `UsageMeter` is removed in a later release.
- `ButtonLink` (Svelte and Astro) is deprecated. It only presets `data-slot="button-link"` on `Button`. Both files and exports stay.
  - Migrate: `<ButtonLink href=…>` becomes `<Button href=…>` with the same props; `data-slot` changes from `button-link` to `button`.

### Removed

- **Breaking:** the deprecated aliases are removed from both kits: `RailNav`, `Toc`, `DocsNav`, `Segmented`, `LineTabs`, `PageTabs`, `CommandBar`, `CommandBox`, `LinkBar`, `KindTag`, `SocialIcon`, `CalmFooter` and `ExperienceRail`. Their component files, barrel exports, prop types and the `segmented-change` event go with them.
  - Migrate: `<RailNav kind="location">` becomes `<Rail driver="static">` (`driver="route"` for `kind="page"`); `<Toc>` becomes `<Rail driver="scrollspy">`; `<DocsNav>` becomes `<Rail groups driver="route" filter>`; `<Segmented options>` becomes `<TabStrip variant="segmented" driver="pressed" items>`, and its `data-slot` is now `tab-strip`; `<LineTabs>` becomes `<TabStrip variant="line" driver="panel">`; `<PageTabs>` becomes `<TabStrip variant="line" driver="route">`; `<CommandBar>` becomes `<CopyRow kind="command" size="card">`; `<CommandBox>` becomes `<CopyRow kind="command" size="control" copy="icon">`; `<LinkBar>` becomes `<CopyRow kind="url" size="card">`; `<KindTag kind>` becomes `<Tag tone={KIND_TONE[kind]} data-kind={kind}>`; `<SocialIcon platform>` becomes `<BrandIcon platform>`; `<CalmFooter>` becomes `<SiteFooter variant="calm">`; `<ExperienceRail roles>` becomes `<Timeline variant="axis" items={roles}>`, and the wrapper `div` with `data-slot="experience-rail"` is gone.
- `toc_click` analytics now also counts clicks on the docs "On this page" rail, which is a `Rail driver="scrollspy"` with `data-slot="toc"`. Expect the count to rise on docs pages; annotate the dashboard before comparing it with older periods.
- **Breaking:** `EmptyNote` is removed from both kits. Its look is `EmptyState size="inline"`.
  - Migrate: `<EmptyNote>text</EmptyNote>` becomes `<EmptyState size="inline">text</EmptyState>` in Astro, or `<EmptyState size="inline" title="text" />` in Svelte. Deep imports of `blocks/app/states/empty-state.svelte` move to `blocks/site/empty-state.svelte`; the barrel export does not change. The one-line note's `data-slot` changes from `empty-note` to `empty-state`.
- **Breaking:** `EmptyState` `size="section"` and `size="compact"` are removed. `size` takes `inline` or `block`, and `block` is the page-size look.
  - Migrate: drop the `size` prop for the block look, or pass `size="block"`.
- **Breaking:** the Svelte `SkeletonText`, `SkeletonTable`, `SkeletonStats` and `SkeletonDetails` blocks and `TableSkeletonRows` are removed.
  - Migrate: `<SkeletonText lines={3} />` becomes `<Skeleton shape="text" lines={3} />`, and likewise `shape="table"`, `shape="stats"` and `shape="details"`. Rows inside a real table take `shape="table-rows"` with `columns`, in place of `TableSkeletonRows`.
- **Breaking:** the deprecated `kindTone` re-export from the Astro content types is removed.
  - Migrate: import `KIND_TONE` from `@hmziqrs/brand-core/changelog` instead.
- **Breaking:** the live-widget cluster is removed from both kits: `LiveWidget`, `LiveActivity`, `LiveNotification`, `LiveDemo` and `LivePages`, the `@hmziqrs/brand-core/live`, `@hmziqrs/brand-core/live-pages` and `@hmziqrs/brand-core/live.css` exports, and the `/live` routes of both starters. `LiveBentoCard` stays.
  - Migrate: delete the imports of those components and of `live.css`. For a scene carousel, use `LiveBentoCard`. The other pieces have no drop-in replacement: build the view from `Card`, `Notice` or `ListRow`.
- **Breaking:** `nav-bar-announcement.astro` (`@hmziqrs/brand-astro/components/nav-bar-announcement.astro`) is removed. It only re-rendered `Announcement` with the same props, and nothing imported it.
  - Migrate: import `Announcement` from `@hmziqrs/brand-astro/components/announcement.astro` and pass the same props.

- **Breaking:** the `font` option of the logo look is removed, with the logo tweaker's Font picker and its Mono preset. Logos always set in the sans face.
  - Migrate: drop `font` from `look`; logos use the sans face.
- **Breaking:** `DotFooter`, `GlyphFooter`, `HatchFooter`, `HeatFooter`, `MaterialFooter` and `VoxelFooter` are removed from both kits. Each one is `SiteFooter` with a `backdrop`: `none` (the default), `dot`, `glyph`, `hatch`, `heat`, `material` or `voxel`.
  - Migrate: `<MaterialFooter …>` becomes `<SiteFooter backdrop="material" …>`, and likewise for the other five. `site`, `tagline`, `columns`, `socials`, `legal`, `status`, `command`, `contact`, `cta`, `aside`, `hint` and `preset` keep their names on `SiteFooter`. A backdrop footer drops the large signature wordmark, because the backdrop already sets the name. The `*FooterProps` types, `FooterFrameProps` and `GlyphFooterLabels` are removed from `@hmziqrs/brand-core/props`, and their `/blocks/footers/<name>/` pages redirect to `/blocks/footers/#site-footer`. The backdrop variants render through `SiteFooter`'s markup fixtures (`SiteFooter#dot` and so on).

### Fixed

- `DocsLayout` (Astro and Svelte) now puts `page.desc ?? page.lede` in `<head>` meta and passes a visible `lede` to `DocsTitle` only when `page.desc` and `page.lede` are both set and distinct, avoiding `duplicate-lede` failures on docs sites.
- `apps/site` pre-bundles Three.js scene modules in `vite.optimizeDeps.include` so dev-server rebuilds of `brand-core` do not return `504 Outdated Optimize Dep` for dynamic `Scene` imports.
- `packages/brand-core/book.css` delays `visibility: hidden` on the back face during flip transitions (disabled under `prefers-reduced-motion: reduce`).
- `ReadingShell` and `PostArticle` no longer reserve the end column's grid track below 60rem, where the end rail is hidden, so the article gets the full width on `LegalDocument` and `PostArticle` with an aside. The `PostArticle` aside in left mode no longer collapses to zero width.
- The active item of a segmented `TabStrip` shows its label in `text-foreground` instead of `text-brand-ink`, so it meets WCAG AA contrast on the `bg-primary/10` fill. Line tab strips are unchanged.
- The blocks wall on brand.hmziq.rs previews the 10 app templates (`groundwork-board` through `tunnel-share`) instead of saying "Preview not available". Each template has its own page under `/blocks/templates/<name>/`, rendered as a Svelte island from the kit source.
- Astro SearchModal and DocsSearch dialogs are centred in right-to-left pages (a native dialog ignored the left offset in RTL).
- `claimHotkey` no longer claims a key for an element inside a closed `<dialog>`, so a hidden DocsSearch or palette anchor does not swallow `/` or Ctrl+K while opening nothing. The Astro `CommandPalette` hotkey anchor sits beside its dialog, as in `SearchModal`. `DocsSearch` in both kits claims `/` and Ctrl+K only from a visible trigger.
- The `Rail` scroll-spy (Astro and Svelte) ignores headings that are not rendered, so a heading in a hidden `TabStrip` panel is never marked active. Rail items whose target is not rendered are hidden, and the rail re-checks them when a `hidden` attribute changes, so the "On this page" list of `/docs/install/` shows only the open framework's headings.
- `MaterialText` and `MaterialStage` in both kits. `MaterialText` fills its container (`inline-size: 100%`), so it no longer collapses to zero width when it is a flex item. Its shader fill is redrawn when a `dir` attribute changes, and it lines up with its letters in RTL instead of ghosting beside them. The `named` chip of `MaterialStage` is now a row above the frame rather than an absolute overlay, so it cannot cover the frame.
- RTL popups in both kits: floating content follows the direction of its trigger. In the Svelte kit, Popover, Tooltip, HoverCard, DropdownMenu, ContextMenu, Menubar, Select and Combobox lists render right-to-left under an RTL page, so their edges align with the trigger in RTL as they do in LTR. In the Astro kit, the Combobox list matches its trigger's width and start edge in both directions, and the DropdownMenu submenu opens with ArrowLeft and closes with ArrowRight under `dir="rtl"`.
- Controls in both kits: the Svelte `Slider` moves by `largeStep` (10 by default) on PageUp and PageDown, as the Astro `Slider` already did. The Astro `Sidebar` owns its Ctrl/Cmd+B shortcut now: the `@starwind-ui/runtime` document listener is off (it ran for hidden and inert providers and called `preventDefault`), and the shortcut claims the key with `claimHotkey`, so both kits follow the same claim rule. The Svelte sidebar checks `defaultPrevented` again. Checked colour is now `primary` in Astro Checkbox, Switch and Slider (was foreground), matching Svelte. The Astro `Sidebar` and Svelte `Sidebar` both skip the Ctrl/Cmd+B shortcut when focus is in an input, textarea, select or contenteditable region (`isEditableTarget` in `@hmziqrs/brand-core/interactive`).
- Landing pages and landing blocks were re-audited against the brand rules: the brand site home, marketing pages, both starter landings, live pages and shared hero/section blocks drop remaining default ledes and filler header copy, localise CTA/announcement/navigation links and canonical/hreflang paths, restore skip-link stacking and `main#main` targets, use shared `OutlineCard`/`Button`/`InlineCode`/`TabStrip`/`SectionBlock` composition, fix the duplicate part count, nested containers, anchors, host-accent dark-mode specificity, live widget/carousel/step-demo nested radii, and remove hover-driven transform/opacity/clip-path motion from `SurfaceTile`, `Book`, `DitherName` and promo cards. Starter sites now share a Svelte `defineSite` config for metadata/OG/social parity and fresh-release status; the Svelte starter stops duplicating theme-init and newsletter/CTA literals and the Astro starter no longer emits query strings in canonical URLs. The footer-`newsletter` removal above also closes the footer-form rule gap.
- `NavBar` now draws a subtle per-element text and icon aura (token-based `text-shadow` and `drop-shadow` on nav links, the brand link, ghost buttons and icon toggles; buttons with their own background are left alone) so frosted-glass headers stay readable over light backgrounds and media without a full-width overlay. Nav links use the full foreground colour in both themes (pure black in light, pure white in dark) so the bar stays readable when it sits over light content, and they carry the same brand-ink underline as footer links on hover, focus and the current page; the theme toggle icon uses the same foreground colour and soft hover instead of the old muted grey. The recipe page drops card numbers and the “What I did” blocks and merges the “Have these ready” cards to one text each; step cards show faint animated rings anchored in the bottom-right that start halfway down the card and bleed past its bottom edge; the rings fade in on hover or focus, then run a single colour ripple through the rings after the fade finishes, while the home hero rings use the tall frame so the full fingerprint fits vertically.
- `DitherName` fills every glyph cell and uses the light token only for a sparse texture, so names read as solid orange wordmarks instead of perforated ones; the brand period stays a solid square.
- Heading descriptions are opt-in across shared pages: `FaqPage`, `PricingPage`, `PricingCompare`, `ContactDirect`, `AboutEssay`, `NotFoundPage`, `BlogIndex`, `DocsTitle`, footers and `ReleaseDesk` accept optional ledes or taglines and omit them when absent. The site, starters, example data, docs pages, the `MagazineIndex` shelf and Svelte app pages no longer render filler descriptions after headings.
- Header descriptions are opt-in: `PageHero` accepts an optional `lede`, the promo, media, changelog and stack pages drop filler descriptions, `SectionHead` ledes carry `data-slot="section-head-lede"`, and both starter changelog pages match. `FooterFamily` honors a custom `site.family.title`, footer bottom spacing holds when legal copy is empty, the fixed nav bar stays above promo popups, and the promo previews isolate their stacking contexts.
- `formatDate` and `formatDateParts` keep date-only ISO strings on their date in every time zone, and `formatBytes` uses bytes below 1 KB instead of fractions of a kilobyte.
- Astro `FooterShell`, the art footers and `SiteFooter` show the credit separator only when legal copy is present.
- `ConfirmAction` `returnFocus` consistently accepts a boolean, selector or element: `true` returns to the opener, `false` leaves focus alone.
- Astro `ConsentBanner` respects stored consent even when `open` is passed; `ErrorState` compact renders its default description; `RichBlocks` ordered-list numbers use locale formatting through `NumberedHeading`; `brandkit_common_delete` is back in the common pack.
- `hmziq-brand i18n` catches bare `paraglideVitePlugin` configs beside `brandI18n`, unresolvable `plugin-message-format` modules, numeric counts in non-English messages and untranslated project messages.
- `SettingRow` keeps long descriptions readable: actions align to the end, button labels wrap, the status row has a gap, and the retry button shows only with `onRetry`.
- Long words and URLs no longer overflow Hero, SectionHead, StatusPanel, DotFooter, PostCard, DocsTitle, DocsPager, CatalogCard, StatCard, CommandPalette, DetailList, AppPageHeader, NotificationList, TerminalWindow, Notice, ConsentBanner and FieldRow at 320px; TabStrip scrolls instead of spilling out of its border; the type recipes wrap anywhere.
- Svelte `{#each}` blocks are keyed by identity, not display text.
- Accent titles keep the text after the accent, and a missing accent no longer truncates the title.
- The Astro release list rebuilds "Show all N changes" and "Open N older releases" with the right plural after a filter.
- The Switch thumb moves the right way under `dir="rtl"`; calendar arrows no longer flip twice; select item padding and check position are logical; tooltips stay closed on touch-only devices.
- Floating Banner and ConsentBanner with `placement="end"` sit on the end side from `sm` up.
- Toast close buttons and the password eye button have accessible names, and password text no longer runs under the eye button.
- ConfirmAction emphasises the typed word again, and FileDrop its prompt.
- `PostHeader` renders `back`; Svelte `SiteLayout` passes `path` to `SiteHead` (canonical and og:url per page); Astro `SiteLayout` sets `<html lang dir>` from the request locale; Astro `SiteFooter` accepts `slot="legal"` and `slot="legal-after"` and keeps its legal text when the slot is empty.
- `ErrorState` compact renders its description; `NoResults` shows the clear button only with `clearHref` or `onClear`; `FilterChip` Apply is `type="button"`.
- Apps that import the `@hmziqrs/brand-svelte` barrel build without `three` installed.
- Registry ui items install into the ui alias, not `ui/ui/`.
- Astro static builds no longer warn about `Astro.request.headers` from the i18n middleware.
- `brandSources` writes an empty file when the app imports no kit file, and `tokens.json` font stacks collapse CSS whitespace.
- Svelte `SiteHead` no longer points the canonical and `og:url` of every page at `/` when no `pathname`, `url` or `canonical` is given.
- `SurfaceBento` places any number of surfaces, with or without the card, with no empty cell; `NewsletterBand` shows subscribe and RSS actions when `form` is set without `site.newsletter`; `FooterBottom` legal text, `StatTile` values and labels, and `Notice` wrap long words.
- A `LegalSection` whose title slugs to nothing gets `section-<n>` instead of a shared `l-` id; the `AppShell` top layout header shares the content's edge on wide screens.
- `Tag`, `Kbd` and `Badge` isolate their text (`unicode-bidi: isolate`), `FileDrop` isolates file names inside its sentences, and `Slider` puts value 0 at the inline start under `dir="rtl"` in both kits.
- `CopyButton` `oncopied` receives the copied text.
- `rtl:` and `ltr:` styles follow the nearest `dir` attribute, not the nearest `dir="rtl"` ancestor, so LTR regions inside RTL pages (and the reverse) render the right way: breadcrumb separators, arrows and icon mirroring, the Switch thumb, slider, carousel progress, scroll-fade masks, shimmer direction and Arabic letter-spacing all follow the region they sit in.
  - Note for consumers: Vite 8's default CSS target lowers `:dir()` into a `:lang()` list, so set `build.cssTarget` to `["chrome120", "safari16.4", "firefox120"]` (as `boilerplates/svelte-app/vite.config.ts` does) for explicit `dir` attributes to win.
- `CodeBlock`: the code panel fills the block's width, and the copy button sits in a column beside the code instead of over it, both with file tabs and without a title bar. Long lines no longer run under the button.
- `CodeLines` sets `dir="ltr"` on its wrapper and its code, so in RTL pages every line's number and code share one left edge, each line shows in source order, and its punctuation is not reordered.
- `LocaleSwitcher` in both kits: the language list takes no layout space while the menu is closed. When open, it aligns to the trigger's end edge and stays inside the viewport at 360px in LTR and RTL. The new `align` prop (`"start"` or `"end"`, default `"end"`) aligns it to the start edge instead; the docs preferences demos pass `"start"` because their trigger sits at the start edge and the list clipped there at 360px. `hrefFor` no longer leaks into the rendered attributes.
- `Testimonials` grid in both kits: the card list has `grid-cols-1` at every width, so it no longer widens the page at 360px (`/kit/site/` in the Astro starter measured 373px wide).
- Grids in the blocks and components that set columns only from `sm:`, `md:` or `lg:` get a `grid-cols-1` base in both kits (`PostList`, `ProjectIndex`, `ProviderPage`, `ContactChannels`, `ContactDirect`, `NotFoundPage`, `RichBlocks`, `CvPage`, `HeroShell`, `FlowSteps`, `StepCards`, `CryptoDonate`, and the Svelte `SystemOverview` template), so an implicit column can no longer grow to a wide child's min-content and widen the page at 360px. `HeroShell` and the Astro starter's `/kit/site/` and `/kit/changelog/` are the cases measured. The heading copy link in `DocsLayout` sits 24px into the gutter below `md` instead of 32px, so it no longer leaves the screen at 360px. The heading copy link now covers only the 24px gutter, so it never covers heading text, even on hover or focus.
- `FitWordmark` keeps its left-to-right layout on right-to-left pages: its root sets `dir="ltr"` in both kits, so the mark no longer mirrors and the name no longer overflows at 360px.
- The sr-only skip links in the site layouts and the Svelte app shell, and the Svelte `SettingRow` switch, no longer widen right-to-left pages by a pixel or two: the skip links take `m-0`, and `SettingRow` is `relative` so its hidden input stays inside it (362px on `/app/settings/notifications/` before).
- Long unbroken tool page titles wrap instead of running past the edge (the docs tool page title takes `break-words`).
- `createI18nMiddleware` answers a localized request for a page the app does not have with a real 404 and the localized 404 page. A dynamic route with no page for the slug (Astro's `NoMatchingStaticPathFound`, or the production build's "Unexpectedly unable to find a component instance for route" error) and a base route that answers 404 both become that 404. It used to rewrite `/ar/<path>` to the base route first, so a missing dynamic page (`/ar/docs/<missing>/`, `/ar/blog/<missing>/`, `/ar/category/<missing>/`, `/ar/tags/<missing>/`, `/ar/og/<missing>.png`, `/ar/<missing>.md` and `.txt`) answered 500. Every other rewrite error still propagates as a 500, so a render bug in a base route stays visible.
- **Behaviour change:** `createI18nMiddleware` serves an app's own localized route (`pages/ar/...`) before it tries the base route. Before, the base route was rewritten first, so an own `/ar/<path>` page was shadowed when a base route matched the same path.
- `localizedHrefFor` finds a docs page for a link with a query or fragment (`/docs/intro?x=1`, `/docs/intro#top`), so those links keep the locale instead of falling back to the base locale.
- The site footer's RSS link, the `<head>` feed links and the byline's site author link follow the current locale (`/ar/feed.xml`, `/ar/about`). The Astro starter's kit pages get their localized nav and footer from the new `KitSite` layout, and their demo links point at the localized paths.
- `localizedAlternates` (and the sitemap and `LocalizedHead` built on it) points `x-default` and the self canonical at the first locale the page exists in when the base locale does not have it. Pages that exist only in Arabic, such as Arabic-only tags and categories, no longer advertise a base-locale `x-default` that answers 404.

## [0.2.7] - 2026-12-14

### Added

- `controls` rule in `@hmziqrs/brand-check` banning `rounded-pill` on button/input/select/textarea controls (switches excluded).
- Per-scope `ban` class list in `@hmziqrs/brand-check` (`brand.config.ts`) so projects can block legacy surface/motion tokens per scope.

## [0.2.6] - 2026-12-14

### Added

- `--radius-control-inner` concentric inner radius token (`max(2px, calc(var(--radius-control) - 4px))`) in `@hmziqrs/brand-core/system.css` and `rounded-control-inner` role in `@hmziqrs/brand-check`.

### Fixed

- `TabStrip` in `@hmziqrs/brand-svelte` and `@hmziqrs/brand-astro` now uses `h-9 rounded-control border p-1` with `h-full rounded-control-inner` options so its height (36px) and corner radius align with `Button` in toolbars.

## [0.2.5] - 2026-12-13

### Added

- `ContactPage`, `AboutPage`, and `FaqDocument` data-driven page blocks in `@hmziqrs/brand-svelte` and `@hmziqrs/brand-astro`, backed by shared schemas and class maps in `@hmziqrs/brand-core/contact-page`, `@hmziqrs/brand-core/about-page`, and `@hmziqrs/brand-core/faq-document`.
- `tiktok` social platform in `@hmziqrs/brand-core/social`.
- `copyText` support on `ContactChannels` (Svelte and Astro) with `CopyButton`, and `cols: 2 | 3 | 4`.
- Source-level `above-h1` rule and locked `--text-*` / `--radius-*` token override guard in `@hmziqrs/brand-check`.

### Fixed

- `brand-astro` `SitePage` and `PageIntro` no longer emit an empty `actions` wrapper `<div>` when the `actions` slot is unused, eliminating 32px of phantom vertical space below the page heading.

## [0.2.4] - 2026-12-12

### Changed

- Keep oxide orange consistent across light and dark themes, with regression coverage for brand color roles.
- Contrast reports distinguish light-mode waivers from AA passes and continue to fail when dark-mode contrast misses the target. The Svelte color guide marks waived checks.

## [0.2.3] - 2026-12-11

### Added

- `SiteLayout` renders a "Skip to content" link (the new `nav.skip` string) as the first focusable element, shown on keyboard focus, and `<main>` has `id="main"`, in Astro and Svelte. Before, the first Tab landed on the logo.
- `brandLucide()` Vite plugin in `@hmziqrs/brand-core/vite` (wired into `brand()` and the Svelte kit) rewrites `@lucide/astro` and `@lucide/svelte` barrel imports into direct icon paths with a scanner-safe transform.
- `trailingSlash` option on `defineSite()` / `site.link()` and `applyTrailingSlash()` in `@hmziqrs/brand-core/paths`.
- `PostArticle` `aside` and `before-newsletter` slots (Astro) and snippets (Svelte), plus `recipes.railAside` in `@hmziqrs/brand-core`.
- `PictureCard` `fetchpriority` prop (forwarded by `PostList`) and `PostList` `leadAs` prop with `h1` allowed in `HeadingLevel`, in Astro and Svelte.
- `SiteFooter` `legal-after` slot (Astro) and snippet (Svelte), and `LegalDocument` `t.history` label override.

### Changed

- Prose links in `@hmziqrs/brand-core/prose.css` use `--brand-ink` so link contrast holds in both light and dark modes.
- `PictureCard` renders its `<h1>` before its media in DOM order when `as="h1"` while preserving visual card layout via CSS.
- Three.js scenes in `@hmziqrs/brand-core` split per scene kind with dynamic imports, package manifests declare `sideEffects` for tree-shaking, and Markdown code highlighting skips Shiki on documents without fenced code blocks.
- Hardened oxlint presets, `brand-check` rules, and strict Astro/Svelte typechecks, along with CI/CD pipeline gates, caching, Pages safety, and Cloudflare `_headers` security and `Cache-Control` rules.

### Fixed

- `brand()`'s Tailwind sources follow `import { X } from "@hmziqrs/brand-astro"`, narrowing named barrel imports to the files they reference, tracing extra source siblings, and skipping commented or type-only imports; `check: "error"` now fails the build when loaded kit files are missing from the generated Tailwind sources.
- `brand()` loaded the site module in development mode and without the site's `.env` files, so `import.meta.env` in `site.ts` was wrong during `astro build`. It now loads in the command's mode with the variables from `vite.envDir` (or the project root), and a site module that fails to load is a warning instead of an info line.
- Element ids in `ConsentBanner`, `NewsletterForm`, `CommandPalette`, `NavBar` menus, `TabStrip`, `CommentThread`, `PricingCompare`, `MagazineIndex`, `LiveWidget`, `CodeBlock` and `HorizonRings` came from `Math.random()`, `crypto.randomUUID()` or a process-wide counter, so every build and request changed them. They now count per page (`consent-1`, `consent-2`), and the Svelte `NewsletterForm` uses `$props.id()`.
- `brandTextures({ path })` serves textures in dev and emits them in a build under the given path, the same path client code requests, instead of always under `_brand/textures/`.
- The Markdown table plugin keeps GFM column alignment as `text-center` / `text-right` on header and body cells, and its scroll container is focusable (`tabindex="0"`, the kit's focus ring), so a keyboard can scroll a wide table.
- Canvas motion (the footer hatch and other `mountCanvas` pieces) stops requesting animation frames while off-screen or in a hidden tab and resumes without a time jump, instead of running a 60 fps loop on every page.
- `SiteFooter` deduplicates RSS links when an RSS feed link is already included in footer links.
- `opentype.js` SVG path serialization writes path commands directly instead of emitting `NaN` coordinates in generated wordmark, lockup, and icon SVGs.
- `hmziq-brand contrast` prints `waived` instead of `ok` for a pair that passes only because it is drawn in the brand color, so a low light-mode ratio is no longer shown as passing.
- `hmziq-brand fmt` and `hmziq-brand lint` remove their temporary `.hmziq-brand-*` config from the project root when interrupted (including SIGHUP and interrupts before the tool spawns), isolate concurrent temporary configs, and pass a repeated Ctrl-C on to oxfmt/oxlint instead of exiting before cleanup.
- New-project generation installs the current kit version and respects the age gate.

## [0.2.2] - 2026-12-09

### Fixed

- Floating `ConsentBanner` card uses `w-auto sm:w-full` so it stays inside `inset-x-4` on mobile viewports narrower than 416px instead of overflowing 1rem off the right edge.

## [0.2.1] - 2026-12-09

### Fixed

- Pack releases with `bun pm pack` before `npm publish` in CI so `workspace:` dependencies resolve to semver ranges instead of leaking `workspace:^` to npm.

## [0.2.0] - 2026-12-09

### Added

- `PostArticle` sticky `<aside>` with a `rail` slot (Astro) and `rail` snippet (Svelte), rendered whenever a TOC or rail content is present.
- `StatusPanel` block in `@hmziqrs/brand-astro` and `@hmziqrs/brand-svelte`, and `Turnstile` component in `@hmziqrs/brand-astro` synced with `getTheme`/`onThemeChange`.
- `pictureClass` prop on `PictureCard` (forwarded by `PostList`) in both Astro and Svelte, `clientRouter` on `SiteHeadProps`, and the root `.` export in `@hmziqrs/brand-astro`.
- `@hmziqrs/brand-core/tokens`: the light and dark colors precomputed as `hex`, `rgb`, `oklch`, `alpha` and `solid`, plus `cssVars`, `radii`, `fontWeights`, `fontStacks` and the bundled font files, for Workers, React Native, email templates and OG renderers that can't read CSS. A test keeps them in step with `palette.css` and `system.css`; `bun run --cwd packages/brand-core tokens` regenerates them.
- `@hmziqrs/brand-core/email`: `renderEmailShell`, `emailButton` and email-safe inline styles in the brand colors, with no Node or DOM dependency.
- `blog()` and `collectionPage()` in `@hmziqrs/brand-core/structured-data`, and `isPartOf` on `blogPosting()`.
- `signedSite(site, symbol)` and `signedPath(url, site)` in `@hmziqrs/brand-core/social/signed`: a signed card's wordmark, byline, host and path from a `defineSite` config.
- `@hmziqrs/brand-check/oxlint/server`: turns `no-console` off in `**/src/**` for APIs, workers and tools. `serverOverride(globs)` does the same for chosen folders of a monorepo.
- `scopes[].since` in `brand.config.ts`: a scope's own git revision for `comments` and `suppressions`, falling back to the top-level `since`.
- `hmziq-brand check` warns when a scope's `html` folder is missing or holds no pages, naming the HTML rules that did not run, instead of passing quietly.
- The shared oxfmt config ignores `**/dist/**`, `**/.astro/**`, `**/.expo/**`, `**/.turbo/**` and `**/.wrangler/**`.

### Changed

- `hmziq-brand lint` passes a local `oxlint.config.*` that already extends the presets with `-c` as it is, and otherwise adds only the presets it leaves out, so no preset is extended twice. The type-aware preset is added only when `oxlint-tsgolint` is installed.
- `hmziq-brand hook` runs oxlint with the same presets and flags as `hmziq-brand lint`, `--type-aware` included when `oxlint-tsgolint` is installed.
- `hmziq-brand fmt` merges a local `.oxfmtrc.json` or `.oxfmtrc.jsonc` on top of the shared config, adding its `ignorePatterns` to the shared ones, instead of letting it replace the shared config.
- **Breaking:** `@hmziqrs/brand-check` needs Node 22.18 or later, the first Node that strips types from `brand.config.ts` and `oxlint.config.ts` by default.
  - Migrate: upgrade Node to 22.18 or later, or run `hmziq-brand` with Bun.

### Fixed

- `Resvg` from `@resvg/resvg-js` (or `@resvg/resvg-wasm`) fits `Ctx["Resvg"]` in `@hmziqrs/brand-core/social/parts` without `as unknown as`. `Ctx` takes `fontBuffers` as well as `fontFiles`.

## [0.1.0] - 2026-12-09

_First release on npm_

### Added

- `@hmziqrs/brand-core`, `@hmziqrs/brand-astro`, `@hmziqrs/brand-svelte` and `@hmziqrs/brand-check` are on npm. Install them with `bun add` instead of a `vendor/brand` git submodule.
- `hmziq-brand`, the brand check's command: `check` runs the source rules and the built-page rules, `contrast` measures a palette in light and dark, `lint` and `fmt` run oxlint and oxfmt with the shared presets, `init` writes the config files for a new repo, and `hook` checks the file an editing agent just wrote.
- One brand config, `brand.config.ts` (or `"brand"` in `package.json`), found by walking up from the file being checked. Named scopes set the paths, the built pages, the stylesheet, a `hmziq` or `core` rule profile, extra rules, exemptions and warn-only rules, and unknown keys are errors. `hmziq-brand check`, `brand()` and the hook all read it.
- Shared presets in `@hmziqrs/brand-check`: `./oxlint`, `./oxlint/type-aware`, `./oxfmt.json` and `./tsconfig.strict.json`, a strictness-only overlay that leaves each framework's own tsconfig base in charge.
- A palette contract for sites in other colors: `theme.css` is now `palette.css` (the colors) plus `system.css` (type, radii, spacing, layers). Components draw with `--brand`, `--on-brand`, `--brand-ink`, `--brand-display` and `.band-brand`; a site swaps `palette.css`, sets `theme` in its brand config, and `hmziq-brand contrast` checks every pair and any missing token. `SiteHead` takes its `theme-color` from the palette, and `@hmziqrs/brand-astro/styles/base.css` is the kit without the hmziq palette.
- `@hmziqrs/brand-core/social/*` (`parts`, `settings`, `signed`, `og`, `banners`, `thumbnail`): the link-card renderers, so a site draws its own social cards. `@hmziqrs/brand-core/assets/fonts/*`: the Onest and JetBrains Mono files they measure and render with.
- A changelog any project can keep: write `CHANGELOG.md` in Keep a Changelog format, like this one, and `<ReleaseTimelinePage {...changelogPage(markdown)} />` renders it, newest release open, with counts, search and kind filters once there are two releases. `parseChangelog` (which skips `[Unreleased]` and the link references), `unreleasedChanges`, `hasRelease`, `changelogPage` and `changelogSummary` (the latest version and the totals, for footers and link cards) are in `@hmziqrs/brand-core/changelog`, for Astro and Svelte alike.
- `Skeleton` (Astro) takes the same `shape` as Svelte: `text` (with `lines`), `table` (with `columns`), `table-rows` (with `rows` and `columns`, inside a table body), `stats` (with `count`) and `details` (with `rows`), so the Astro and Svelte skeletons match.
- This changelog and its page on the brand site. The Astro and SvelteKit boilerplates start with a `CHANGELOG.md` behind their changelog page, announcement bar and footer version.

### Changed

- **Breaking:** the brand check's command is `hmziq-brand`, not `brand`.
  - Migrate: replace `bunx brand check` with `bunx hmziq-brand check` in scripts and CI.
- **Breaking:** kickers and eyebrows are gone: the `Kicker` block, `type.kicker`, and the `kicker` and `eyebrow` props and slots on sections, heroes, cards and site blocks. A heading carries itself.
  - Migrate: delete those props and slots; put anything that still matters in the heading or the lede.
- **Breaking:** `theme.css` is now two imports, `palette.css` and `system.css`. Stylesheets that import it keep working, but code that reads its text, such as `theme.css?raw` passed to `readTheme`, finds no tokens.
  - Migrate: import `@hmziqrs/brand-core/palette.css?raw` and `@hmziqrs/brand-core/system.css?raw` and pass the two, joined, to `readTheme`.
- The brand orange is one color in light and dark. Text drawn in it is held to AA contrast in dark mode, where it is read most; a palette that gives `--brand-ink` its own color is held to AA in both modes.
- LinkedIn draws its mark from the social registry in footers, share bars, bylines and contact rows, instead of its written name.
- `@hmziqrs/brand-astro/integration` and `@hmziqrs/brand-check` ship compiled JavaScript, so Node-run Astro builds load them; the `hmziq-brand` command runs on Node 22.12 or later and on Bun.
- `@hmziqrs/brand-check` is an optional peer of `@hmziqrs/brand-astro`: install it to have `brand()` check built pages.
- Source checks skip what `.gitignore` ignores, and allow `/// <reference>` lines, `/* why: */` block comments and `@ts-expect-error` with a description.

### Removed

- `scripts/consumer-update.ts` and `brand()`'s version notice, which read the git tags of a `vendor/brand` submodule. Read this file in `node_modules/@hmziqrs/brand-core` instead.

### Fixed

- A code block with no title bar kept its copy button over the first line of code. The button now sits on the page color with room kept at the end of the line, in Astro and Svelte, in `Prose` and `CodeBlock`.
- `brand()`'s check of built pages ignored the site's settings. It now uses the same brand config as `hmziq-brand check`, scope by scope, and still honours `exempt` and `warn` under `brand.check` in `package.json`.
- Registry items asked for `@hmziqrs/brand-core@0.0.0`, which was never published. They ask for the released version.

[Unreleased]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.7.1...HEAD
[0.7.1]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.7.0...@hmziqrs/brand-core@0.7.1
[0.7.0]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.6.6...@hmziqrs/brand-core@0.7.0
[0.6.6]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.6.5...@hmziqrs/brand-core@0.6.6
[0.6.5]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.6.4...@hmziqrs/brand-core@0.6.5
[0.6.4]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.6.3...@hmziqrs/brand-core@0.6.4
[0.6.3]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.6.2...@hmziqrs/brand-core@0.6.3
[0.6.2]: https://github.com/hmziqrs/brand/compare/c2fd4585...@hmziqrs/brand-core@0.6.2
[0.6.1]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.6.0...c2fd4585
[0.6.0]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.5.5...@hmziqrs/brand-core@0.6.0
[0.5.5]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.5.4...@hmziqrs/brand-core@0.5.5
[0.5.4]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.5.3...@hmziqrs/brand-core@0.5.4
[0.5.3]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.5.2...@hmziqrs/brand-core@0.5.3
[0.5.2]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.5.1...@hmziqrs/brand-core@0.5.2
[0.5.1]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.5.0...@hmziqrs/brand-core@0.5.1
[0.5.0]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.4.7...@hmziqrs/brand-core@0.5.0
[0.4.7]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.4.5...@hmziqrs/brand-core@0.4.7
[0.4.6]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.4.5...a4a72052b046d4d2c781a942fba17a537da523ee
[0.4.5]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.4.4...@hmziqrs/brand-core@0.4.5
[0.4.4]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.4.3...@hmziqrs/brand-core@0.4.4
[0.4.3]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.4.2...@hmziqrs/brand-core@0.4.3
[0.4.2]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.4.1...@hmziqrs/brand-core@0.4.2
[0.4.1]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.4.0...@hmziqrs/brand-core@0.4.1
[0.4.0]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.3.6...@hmziqrs/brand-core@0.4.0
[0.3.6]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.3.5...@hmziqrs/brand-core@0.3.6
[0.3.5]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.3.4...@hmziqrs/brand-core@0.3.5
[0.3.4]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.3.3...@hmziqrs/brand-core@0.3.4
[0.3.3]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.3.2...@hmziqrs/brand-core@0.3.3
[0.3.2]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.3.1...@hmziqrs/brand-core@0.3.2
[0.3.1]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.3.0...@hmziqrs/brand-core@0.3.1
[0.3.0]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.2.7...@hmziqrs/brand-core@0.3.0
[0.2.7]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.2.6...@hmziqrs/brand-core@0.2.7
[0.2.6]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.2.5...@hmziqrs/brand-core@0.2.6
[0.2.5]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.2.4...@hmziqrs/brand-core@0.2.5
[0.2.4]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.2.3...@hmziqrs/brand-core@0.2.4
[0.2.3]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.2.2...@hmziqrs/brand-core@0.2.3
[0.2.2]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.2.1...@hmziqrs/brand-core@0.2.2
[0.2.1]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.2.0...@hmziqrs/brand-core@0.2.1
[0.2.0]: https://github.com/hmziqrs/brand/compare/@hmziqrs/brand-core@0.1.0...@hmziqrs/brand-core@0.2.0
[0.1.0]: https://github.com/hmziqrs/brand/releases/tag/@hmziqrs/brand-core@0.1.0
