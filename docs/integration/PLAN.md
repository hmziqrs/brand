# Astro integration v2: build plan

Status: done (2026-12-03). Historical record; don't execute it as a plan. Live docs: [docs/README.md](../README.md).

Built on master (merged in commit 9a48e957). This file is the contract every builder follows. When a builder's own judgment conflicts with this file, this file wins; when this file is silent, follow BRAND.md, then docs/kits.md.

Source: a brand audit of the blog and three design passes (packaging, components, runtime), reconciled here.

Goal: a site builds its pages from kit pieces configured by one site config, props and safe slots, with no re-implementation, and the brand rules hold by construction.

Out of scope: OG / social card rendering (`assets/social/**`). Sites own their cards. The kit only lets a site point SiteHead at its own images, and the integration has an `extensions` hook for a future card plugin.

---

## 1. Layers (enforced by construction)

| Layer | Lives in | May | May not |
|---|---|---|---|
| L0 tokens + logic | `brand-core` | class-string recipes, data models, pure helpers | render |
| L1 primitives | `components/`, `blocks/site/` small pieces | spread rest, set data-slot | render h1/h2, a Container, read site config (except ThemedImage/SocialIcon for `site.link`) |
| L2 pieces | `components/`, `blocks/content/` | read site config for defaults, render h3 or `as` level | render a Container or h1, fix their own width |
| L3 sections | Section, SectionHead, Hero, PageIntro, PostHeader, NewsletterBand, NavBar, footers | own exactly one Container; render h2 via SectionHead; title sections (Hero, PageIntro, PostHeader) render the h1 | nest a Container; offer a slot/prop before their heading (only SectionHead `kicker` over an h2) |
| L4 templates | SitePage, PostArticle, LegalDocument, NotFoundPage, ReleaseTimelinePage, MagazineIndex, BlogIndex, FaqPage | compose sections, one title section first | render Container directly; slot before the title |
| L5 shell | SiteLayout | html, head, NavBar, main rhythm, footer, dev check | typography |

---

## 2. Shared contracts

### 2.1 Site config: `@hmziq/brand-core/site` (WS-CORE)

`defineSite(input: SiteInput): Site`. One object per site, written in the site's own module (e.g. `apps/web/src/site.ts`, default export). Explicit props always win over the config.

```ts
export interface SiteInput {
  id: SiteId | (string & {})            // roster id selects the icon pack and family row
  url: string                            // production origin, e.g. https://blog.hmziq.rs
  basePath?: string                      // default "/"
  name?: string                          // titles, og:site_name; default roster name
  shortName?: string                     // manifest short_name; default name
  wordmark?: string                      // logo word; default id
  maker?: string | false                 // "by hmziq"; default roster maker
  tagline?: string
  description?: string                   // default meta description; default tagline
  lang?: string                          // <html lang>, default "en"
  locale?: string                        // og:locale, default "en_US"
  nav?: readonly NavItem[]
  cta?: NavCta
  github?: string                        // header outline "GitHub" button
  footer?: { variant?: FooterVariant; columns?: readonly FooterColumn[] }
  socials?: readonly Social[]
  newsletter?: Newsletter
  author?: Author
  topics?: { tones?: Readonly<Record<string, CategoryTone>>; palette?: readonly CategoryTone[]; label?: (t: string) => string; href?: (t: string) => string }
  tags?: { label?: (t: string) => string; href?: (t: string) => string }
  copyright?: { holder?: string; href?: string }
  signature?: string | false             // default "hmziq"
  dates?: { month?: "short" | "long" }   // default "short"
  feeds?: { rss?: string; atom?: string; json?: string; title?: string }
  og?: { image?: HeadImage; xImage?: HeadImage }   // site-default share images; base-less paths
  icons?: boolean | { dir: string }      // default true: serve the roster pack
  theme?: { default?: ThemeMode; storageKey?: string }   // default "dark", "theme"
}

export interface Site {
  id: string; entry?: FamilyEntry; others: readonly FamilyEntry[]   // others filtered by id
  name: string; shortName: string; wordmark: string; maker?: string
  url: string; basePath: string; tagline?: string; description?: string; lang: string; locale: string
  nav: readonly NavItem[]; cta?: NavCta; github?: string
  footer: { variant: FooterVariant; columns: readonly FooterColumn[] }
  socials: readonly Social[]; newsletter?: Newsletter; author?: Author
  signature: string | false; feeds: NonNullable<SiteInput["feeds"]>
  og: NonNullable<SiteInput["og"]>; icons: boolean | { dir: string }
  theme: { default: ThemeMode; storageKey: string }
  copyright: { holder: string; href?: string }; year: number
  legal: string                                   // "© 2026 hmziq." year computed at build
  link(path: string): string                      // joinBase(basePath, path); absolute/mailto/#/// pass through
  isCurrent(item: Pick<NavItem, "href" | "match">, path: string): boolean   // strips base, segment-aware, "/" only matches "/"
  isExternal(href: string): boolean               // absolute http(s) not on url's host; mailto never external
  topicTone(topic: string): CategoryTone; topicLabel(topic: string): string; topicHref?: (t: string) => string
  tagLabel(tag: string): string; tagHref?: (t: string) => string
  date(input: DateInput): string                   // formatDate with dates.month
  handle(platform: SocialPlatform): string | undefined   // "hmziqrs" for x
}
```

Also in core: `family.ts` entries gain `maker` (blog, labs, freeoxide, claude-multi: "by hmziq"; gpui-*: "by freeoxide"; oxlabs: "studio"; hmziq: none).

### 2.2 Vocabulary: `@hmziq/brand-core/vocabulary` (WS-CORE)

Types: `DateInput`, `ImageMeta`, `Picture { src: string | ImageMeta; alt; width?; height?; lineArt? }`, `Link { label; href; external? }`, `FooterLink`, `FooterColumn`, `NavItem { label; href?; match?; children?; current? }`, `NavChild`, `Placement`, `NavCta`, `Social { platform; href; label?; handle?; footer? }`, `Author { name; href?; symbol?; avatar?: Picture; socials? }`, `Newsletter { action; method?; mode?: "json" | "form"; page?; note?; rss?; rename? }`, `Width`, `Layout = "stack" | "split" | "center"`, `Side`, `HeadingLevel`, `CategoryTone = "teal" | "purple" | "pink"`, `PostItem`, `TopicShelf`, `TocItem`, `Channel`. Exact shapes in section 10.

One name per concept across all blocks:
- `lede`: paragraph under a heading. `summary`: one line of an item/card. `description`: SiteHead only. `tagline`: site config only.
- `tone`: a `Tone` value. Topic colors resolve in one place: `site.topicTone(topic)`. Function `tone` props stay accepted for one release.
- `width: "narrow" | "wide"` only on Section, PostHeader, SitePage (Container keeps `size` as alias).
- `variant` visual alternative, `layout` arrangement, `size` scale, `picture: "start" | "end"`, `as` heading level.
- Images: `Picture`. Use `lineArt` (BRAND.md cover rule) not `invert`.

### 2.3 Recipes: `@hmziq/brand-core/recipes` (WS-CORE)

```ts
export const type = {
  display: "text-display font-medium text-balance",
  title: "text-title font-medium text-balance",
  headline: "text-headline font-medium text-balance",
  section: "text-section font-medium text-balance",
  band: "text-4xl md:text-[3.25rem] leading-[1.02] font-medium tracking-[-0.04em] text-balance",
  item: "text-lg font-medium",
  lede: "text-lg leading-relaxed text-muted-foreground max-w-prose",
  body: "text-base leading-relaxed",
  small: "text-sm text-muted-foreground",
  label: "text-sm font-medium text-muted-foreground",   // group names: footer columns, "On this page", "Written by"
  kicker: "text-sm font-medium text-primary",           // only over a section h2, never over an h1
  number: "font-medium tabular-nums text-primary",
} as const
export const focusRing = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
export const measure = "max-w-[46rem]"
export const rail = "lg:grid lg:grid-cols-[12rem_minmax(0,46rem)] lg:gap-x-16"
export const iconSize = { logo: "size-3.5", line: "size-4", tile: "size-4.5", lone: "size-5" } as const
```

The string `font-mono text-[11px] tracking-[0.14em] uppercase` (and any mono/uppercase/tracked label) must not exist in the kit after WS-RULES and the component workstreams. Use `type.label` / `type.kicker` / `type.small` / `type.number`.

### 2.4 Social registry: `@hmziq/brand-core/social` (WS-CORE)

`socialPlatforms`, `platformOf(nameOrHref)`, `socialIcon(platform): SocialGlyph`, `socialLabel`, `shareHref(platform, {url,title,via})`, `shareOrder`. Glyph kinds: `logo` (Simple Icons path, size-3.5), `line` (Lucide mail/rss/link, size-4), `name` (write the word). LinkedIn is `name` per BRAND.md. `simple-icons` becomes a core dependency (external in tsup). Replaces footer-socials logos, byline logos, share-icons.ts (kept as a deprecated re-export).

### 2.5 Runtime core (WS-RUNTIME-CORE)

- `@hmziq/brand-core/theme`: `ThemeMode = "dark" | "light" | "system"`, `themeRuntime(config)` (self-contained, serialized with toString, ES2017-plain), `themeInitScript(config)`, `getTheme`, `setTheme`, `toggleTheme`, `onThemeChange`. Storage key default `"theme"`, values stored as strings (`"system"` included). Events: in `brand:theme-set` `{mode}`, out `brand:theme-change` `{mode, resolved}`. Writes `<html>` class `dark` only, `style.colorScheme`, `data-theme-mode`. Opt-in DOM: `link[rel=icon][data-theme-favicon][data-dark][data-light]` (href swapped), `meta[name=theme-color][data-theme-color][data-dark][data-light]` (content swapped, one tag, no media), `[data-theme-toggle]` (aria-pressed). Survives `astro:before-swap` (paints `newDocument`), `astro:after-swap`, `pageshow` bfcache, `storage`, system changes; MutationObserver on head. Guard `window.__hmziqTheme`.
- `@hmziq/brand-core/page`: `onPage(setup => cleanup)` and `mountEach(selector, mount => cleanup)`. Runs once per page, with or without ClientRouter, cleans up on `astro:before-swap`, keeps `transition:persist` elements. Rule: element wiring, observers, timers go through these. Never `run(); addEventListener("astro:page-load", run)`. Top-level delegated `document` listeners are fine.
- `@hmziq/brand-core/paths`: `joinBase(base, path)`, `stripBase(base, pathname)`, `absoluteUrl(origin, pathOrUrl)`. Policy: the kit never rewrites a URL passed as a prop; it only bases URLs it invents (icons, manifest, default og, feeds, default home href) and paths from the site config (via `site.link`).
- `@hmziq/brand-core/head`: `headTags(page: HeadPage, site: HeadSite, ctx: HeadContext): { title, tags: {tag, attrs}[], jsonLd: string[] }`, `themeColors(themeCss)`, `twitterHandle(v)` (handles `x.com/a?ref=b.c`), `imageType(src)`. One origin for every absolute URL (fixes mixed-domain bug). Types `HeadImage { src; width; height; alt; type? }`, `HeadFeed`, `HeadPage` (title, shareTitle, description, canonical, type website|article|profile, published, modified, authors, section, tags, image|false, xImage|false, card, noindex, robots, locale, twitter, feeds|false, structuredData).
- `@hmziq/brand-core/structured-data`: `webSite`, `blogPosting`, `breadcrumbList`, `person`, `organization`, `serializeJsonLd` (escapes `<`, U+2028, U+2029).
- `@hmziq/brand-core/icon-pack`: `iconPackFiles`, `iconContentType(name)`, `webManifest(pack, { name, shortName, base })` (relative icon srcs, id/start_url/scope = base).

### 2.6 Virtual modules (WS-INTEGRATION provides, everyone consumes)

```ts
declare module "virtual:hmziq/site" {
  export const site: import("@hmziq/brand-core/site").Site
  export const icons: { light: boolean } | false
  export const version: string
}
declare module "virtual:hmziq/icons-server" {   // SSR only
  export const dir: string | null
  export const files: string[]
}
```

- `site`: re-exports the default export of the site module passed as `brand({ site: "./src/site.ts" })`. If `site` is a roster id string (no `/` or `.`), it exports `defineSite({ id, url: <roster href> })`.
- The provider is a plain Vite plugin in core, `brandSite({ site, root, base })` exported from `@hmziq/brand-core/vite`, so copy-mode sites, SvelteKit and the kit's own boilerplate/apps can use it without the Astro integration. The Astro integration wraps it. With no `site` option it serves `defineSite({ id: "example", url: "https://example.com" })` and warns once.
- Kit pieces import `import { site } from "#brand/site.ts"` which re-exports from the virtual module. Never import the virtual module directly elsewhere.
- Types ship in `packages/brand-core/site-env.d.ts` and are injected by the integration with `injectTypes`.
- The integration sets Astro `base` from `site.basePath` when `base` is unset, and errors when both are set and differ.

### 2.7 Integration options: `@hmziq/brand-astro/integration`

```ts
export interface BrandOptions {
  site: string                         // path to the site module, or a roster id
  markdown?: boolean                   // default true: core's 4 rehype plugins on unified(), syntaxHighlight false
  fonts?: boolean                      // default true
  tailwind?: boolean                   // default true: add @tailwindcss/vite if missing
  css?: "auto" | "all"                 // default "auto": generated @source list
  textures?: "auto" | "all" | readonly string[]   // default "auto"
  icons?: boolean                      // default true: inject icon pack routes
  check?: false | "warn" | "error"     // default "warn": HTML rules on built pages
  extensions?: readonly BrandExtension[]   // hook point for OG cards and others
}
```

Plain ESM JS + JSDoc in `packages/brand-astro/integration/` (no build step), with hand-kept `index.d.ts` checked by `tsc --checkJs`.

---

## 3. Packaging (WS-PKG, runs first, alone)

- `packages/brand-astro/package.json`: `exports` `{"./integration": {...}, "./package.json", "./*": "./src/*"}`, `imports` `{"#brand/*": "./src/*"}`, `files`, `sideEffects: ["**/*.css","**/*.astro"]`, `keywords: ["astro-component"]`. Dependencies: everything the kit or its CSS imports at run time (`@astrojs/markdown-remark`, fontsource packages, `@hmziq/brand-core` workspace, `@lucide/astro`, `@starwind-ui/astro`, `@tailwindcss/forms`, `cn`, `shiki`, `simple-icons`, `tailwind-variants`, `tw-animate-css`, `@fontsource/doto`). Peers: `astro ^7`, `tailwindcss ^4.1`, `@tailwindcss/vite ^4.1`, `three` optional. Keep `"private": true` (publishing needs the owner's sign-off). No `"."` barrel export.
- Codemod `scripts/codemods/brand-imports.ts`: rewrite every `$brand/<p>` specifier in brand-astro/src (and boilerplates/astro-app, apps/site) to `#brand/<resolved path with extension>` (folders become `/index.ts`). Uses registry-lib's resolver. Flags `--root --src --to`.
- Gate: `bun run registry:generate` output byte-identical before and after.
- `scripts/registry-lib.ts`: treat `#brand/` like `$brand/`. `scripts/check-parity.ts`: fail on any `$brand/` and on `#brand/` without an extension.
- Drop `paths` from `packages/brand-astro/tsconfig.json` and the alias from its `astro.config.ts`; add `imports` mapping in `boilerplates/astro-app/package.json` and `apps/site/package.json` (`"#brand/*": "@hmziq/brand-astro/*"` if bare targets work per spike R1, else rewrite their imports to `@hmziq/brand-astro/...`).

---

## 4. Integration (WS-INTEGRATION)

Spike results (verified in a scratch Astro 7.4.14 / Vite 8.4.1 / Tailwind 4.3.5 workspace, Bun isolated linker):
- R1: a bare target in a site's package.json `imports` (`"#brand/*": "@hmziq/brand-astro/*"`) resolves in build and `astro check`; the kit's own `#brand/` imports resolve through the kit's package.json. TypeScript needs explicit extensions. For `astro check` to type the kit's internals, the site's tsconfig may need the kit src in `include`.
- R3a: CSS `@import "#brand/..."` resolves through @tailwindcss/vite at both levels (site CSS and kit CSS).
- R3b: Tailwind does NOT pick up kit classes from the module graph; `@source` lines are required. Single-file `@source` lines generate only those files' classes. A Vite `resolve.alias` for `#brand/styles/sources.css` overrides the import even inside the kit's own CSS.
- R4: Astro's crawl marks core as `ssr.external` in dev. Plain `vite.ssr.noExternal: ["@hmziq/brand-core"]` is enough (Astro then drops it from external); no `configEnvironment` plugin needed. Also set `environments.prerender.resolve.noExternal` to match the boilerplate. Build is unaffected either way.

Hooks:
- `astro:config:setup`: resolve paths; stale-core guard (core src newer than dist: warn in dev, fail in build); version notice from CHANGELOG between last-seen and current version; markdown (prepend plugins to an existing unified processor, else `unified({ rehypePlugins })`, always `syntaxHighlight: false`); write `<codegenDir>/sources.css`; `updateConfig({ vite })` with: tailwindcss() if missing, `ssr.noExternal` + `environments.prerender.resolve.noExternal` for `@hmziq/brand-core` (spike R4), `brandTextures()` from core, `hmziq:brand:sources` (dev watcher regenerates sources.css), `hmziq:brand:virtual` (section 2.6), alias `#brand/styles/sources.css` to the generated file; set `base` from site; inject icon routes (section 6); run extensions' `brand:setup`.
- `astro:config:done`: `injectTypes` for the virtual modules.
- `astro:routes:resolved`: note any on-demand route (textures then copy all).
- `astro:build:done`: copy referenced textures; verify every loaded kit file was in sources.css; run `checkHtml` from `@hmziq/brand-check` if `check` set; extensions' `brand:build:done`.

CSS entries (`packages/brand-astro/src/styles/`): `index.css` (tw-animate-css, `#brand/styles/fonts.css`, core theme.css, `./kit.css`, `#brand/styles/sources.css`), `fonts.css`, `sources.css` (fallback: `@source "../"; @source "../../../brand-core/src";`). Site writes `@import "tailwindcss"; @import "#brand/styles/index.css";`.

Generated sources: walk site `srcDir` for `#brand/` / `@hmziq/brand-astro/` imports, follow the kit graph and core exports (dist -> src), add core `src/markdown/*`, `code-theme.ts`, `recipes.ts`, `tones.ts`, `site.ts`, `social.ts` (they hold class strings), add `ctx.addSource()` entries. One `@source` per file, relative to the codegen dir.

Textures: core `shader-posters-lazy.js` (generated, URL-only `<base>_hmziq/textures/<id>-960.webp?v=<hash>`), core `src/vite.ts` `brandTextures({ emit })` (aliases posters to lazy module, dev middleware serves textures), `scripts/generate-shader-posters.ts` writes both modules. `astro:build:done` copies only textures named in the output. `shader-material.astro` client script reads `data-poster-*` attributes instead of importing posters. Svelte and non-integration sites keep the eager module.

---

## 5. Theme, head, lifecycle in Astro (WS-CHROME owns the Astro files)

- `components/theme-init.astro`: `<script is:inline set:html={themeInitScript({ fallback, key })} />` with defaults from `site.theme`.
- `components/theme-toggle.astro`: ghost icon button, `data-theme-toggle`, `aria-pressed`, `aria-label`, Sun `hidden dark:block` / Moon `block dark:hidden`, `[&_svg]:size-5`, one delegated click listener calling `toggleTheme()`. Color-only feedback, no animation.
- `blocks/site/site-head.astro` v2: props = `HeadPage` minus title/image/xImage plus `title?`, `image?: HeadImage | { src: ImageMetadata; alt } | Picture | false`, `xImage?` same, `theme?: boolean` (renders ThemeInit, default true), `icons?: boolean`, `clientRouter?: boolean | "animate" | "swap" | "none"`. Defaults from `site` (name, description, og, feeds, twitter via `site.handle("x")`, locale). Renders title, `headTags()` output, JSON-LD scripts, ThemeInit, ClientRouter, default slot for extra tags. Exports `type Props` as `SiteHeadProps`.
- `src/paths.ts`: `withBase(path)` / `stripBase(pathname)` over `import.meta.env.BASE_URL`.
- `blocks/app/account/user-menu.astro` script: `setTheme(value)`; sync radio group with `getTheme().mode` via `onPage`.

---

## 6. Icon pack v2 (WS-RUNTIME-CORE renders, WS-INTEGRATION serves)

- `assets/logos/source/pack.ts`: emit `favicon-light.svg` when `material === null` (dark palette swapped: `#0A0A0A` tile, `#FAFAFA` letters). Manifest icon `src` relative. Add to `packFileNames`. `--name --symbol --out` gets it too.
- `scripts/assets-lib.ts` `publicCopies`: copy served subset per roster id into `packages/brand-core/icons/<id>/`. Core `files += "icons"`, `exports["./icons/*"]`. `check:assets` must pass.
- Integration `integration/icons.js` + `integration/icon-route.js` + one route file per icon (prerendered endpoints via `injectRoute`). Manifest body via `webManifest()` with `site.name`/`site.shortName`/base. Warn when `publicDir` already has one of the files. SiteHead emits icon links (with the light favicon swap attributes when `icons.light`).

---

## 7. Component APIs (summary; full shapes in section 10)

Chrome (WS-CHROME): NavBar (`currentPath`, `links` default site.nav, `cta` with `on`, `github` labelled outline button, `align`, `variant`, `sticky`, `toggle` default true renders ThemeToggle, slots `start` `end` (`extra` alias) `menu`; no border-b, h-19 per BRAND.md, always wide, same current color desktop and phone, publishes `--nav-h` via `:root:has([data-slot=nav-bar][data-sticky])`). SiteFooter merged (`variant` calm|columns|simple|minimal, `lede`, `columns`, `newsletter: Newsletter | false` that submits, `socials`, `family`, `signature`, slots `intro` `stage` `legal` `end`; CalmFooter = SiteFooter variant calm, with signature). footer-ui label to `type.label`, tag to `<Tag tone="orange">`. FooterFamily filters by id. SocialIcon (new). NewsletterForm (new; inline|stacked; json mode with fetch, rename, 429 countdown, clear messages; slots `captcha` `note`; no validator). ConsentBanner (new; IconTile + Lucide Cookie; core `consent.ts`). SiteLayout rewritten (props `head`, `path`, `rhythm`, `nav`, `footer`, `theme`; slots head, banner, header, nav-end, footer, after; renders SiteHead (which renders ThemeInit), NavBar, main, SiteFooter, BrandDevCheck in dev). BrandDevCheck (new, dev only console warnings).

Sections and pages (WS-SECTIONS): Section (new; the only place besides chrome and title sections that imports Container), SectionHead (`id`, `more`, `as`, kicker `type.kicker`, lede muted, lg = `text-section`), AccentTitle, PageIntro (`title`, `accent`, `lede`, `note`, `size`; slots deprecated; `max-w-[46rem]`), Hero (props title/accent/lede/rings; always wide; rings hidden below md), SitePage (new inner-page template), BackLink (new), ThemedImage (new; lineArt only inverts), NewsletterBand (new), EmptyState (`as`, `lede`), EmptyNote/OutlineCard/BigNumbers fixes, LegalDocument (new; core `LegalDocument` type), LegalPage on top of it (kicker becomes note), NotFoundPage (no kicker, optional fields, `art`), ReleaseTimelinePage (`bare`, `latest`, Keep-a-Changelog kinds incl Deprecated/Security, version not mono), KindTag, ContactChannels (list parity, never show a mailto handle, `summary`, `platform`), LegalSection (allow empty id prefix; no mono numbers).

Blog content (WS-CONTENT): PostHeader (h1 then lede then PostMeta then byline/tags then cover; `back` removed; cover and art in both widths; `width`, `align`, `coverMode: "frame" | "band"` with the sticky band moved from the blog, no gradient scrims, offsets from `--nav-h`), PostArticle (default slot body inside `<Prose size="post">`, `toc`, `author`, `share`, `back` after byline, `related` via PostList pictures, `newsletter` band; slots before/after/related; rail grid `recipes.rail`), PostMeta (`post: PostItem`, site tone/label/date, `<time datetime>`), Byline (`author`, avatar or Mark, linked name, socials via SocialIcon, `type.label`), PictureCard (`image`, `summary` with `dek` alias, `as` default h3, `size` incl `row`, `picture` side, rounded-xl, bg-background frame), PostList (no crash on empty, `variant="pictures"`, `lead`, `columns`), PostCard, PostContents (`numbered`, `type.label`, `--nav-h` offsets, mountEach), ShareBar (`networks`, `via` from site, core social), TopicCards (`href` link mode, `size`), MagazineIndex, BlogIndex (tone deprecations), Prose (`size` post|page|compact, `copy`; styles from core `prose.css`).

Rule fixes (WS-RULES): every other file with mono/uppercase/tracked labels or above-h1 kickers (list in section 9), plus lifecycle adoption for scripts not owned elsewhere.

---

## 8. Decisions made for the owner (report them; easy to flip)

1. LinkedIn renders as a written name (BRAND.md icon rule), not a logo.
2. NavBar follows BRAND.md: h-19, no line. No `compact` variant.
3. Category tones exclude status hues: teal, purple, pink. Topic colors on existing sites change; pin with `site.topics.tones`.
4. `KIND_TONE`: Deprecated = warning, Security = info.
5. `private: true` stays on brand-astro; workspace/submodule consumption is first-class, npm publishing is a later sign-off.
6. One fixed version for core, astro, check, svelte via changesets; 0.x minor = breaking.
7. `brand-check` labels rule starts as warn, flips to error after WS-RULES lands (WS-WIRING does the flip if the kit is clean).
8. Svelte: rule fixes and bug fixes mirrored now (WS-SVELTE); new pieces and prop renames land Astro-first with `pending: "svelte"` in pieces.json.

---

## 9. Workstreams and file ownership

Phase 0: WS-PKG. Phase 1 (parallel): WS-CORE, WS-RUNTIME-CORE, WS-INTEGRATION, WS-TOOLING. Phase 2 (parallel): WS-CHROME, WS-SECTIONS, WS-CONTENT, WS-RULES, WS-SVELTE. Phase 3: WS-WIRING. Phase 4: blog.

All paths relative to the worktree root. `pa/` = `packages/brand-astro/src/`, `pc/` = `packages/brand-core/`.

**WS-PKG**: `packages/brand-astro/package.json`, `packages/brand-astro/tsconfig.json`, `packages/brand-astro/astro.config.ts`, every file under `pa/` (codemod only, no other edits), `scripts/codemods/brand-imports.ts`, `scripts/registry-lib.ts`, `scripts/check-parity.ts`, `packages/brand-astro/registry.json` (regenerated), `boilerplates/astro-app/**` and `apps/site/**` (codemod + package.json `imports` + config alias removal only).

**WS-CORE**: `pa/types.ts` (new, minimal: `Root`, `AstroPiece`, `ChannelIcon`, vocabulary re-exports; WS-WIRING extends it later), `pc/src/{vocabulary,site,social,recipes,format,consent}.ts` (new), `pc/prose.css`, `pc/site-env.d.ts` (new), edits to `pc/src/{tones,family,changelog,legal-page,not-found-page,scroll-spy}.ts`, `pc/src/motion/line-art.ts`, `pc/src/app/format.ts`, `pc/package.json` (its exports, files, simple-icons dep), `pc/tsup.config.ts` (externals), tests `pc/test/{site,social,format,tones,consent,vocabulary}.test.ts`, `pa/blocks/content/types.ts` and `packages/brand-svelte/src/lib/blocks/content/types.ts` (re-export rewrite only).

**WS-RUNTIME-CORE**: `pc/src/{theme,page,paths,head,structured-data,icon-pack}.ts` (new), their tests, `pc/package.json` (its exports, `files += icons`, `./icons/*`, happy-dom devDep), `assets/logos/source/pack.ts`, `scripts/render-assets.ts`, `scripts/assets-lib.ts`, re-rendered `assets/logos/exports/**`, generated `pc/icons/**`.

**WS-INTEGRATION**: `packages/brand-astro/integration/**` (new, incl. icon routes), `pa/styles/{index,fonts,sources}.css` (new), `pc/src/vite.ts`, `pc/shader-posters-lazy.js` + `.d.ts`, `scripts/generate-shader-posters.ts`, `pc/package.json` (its exports `./vite`, `./shaders/posters-lazy`), `pa/components/shader-material.astro`, `scripts/generate-registries.ts` (kit item includes styles/index.css).

**WS-TOOLING**: `packages/brand-check/**` (new), `scripts/check-colors.ts`, `scripts/check-motion.ts`, `scripts/check-labels.ts` (new), `scripts/examples/labels-*`, `scripts/examples/above-h1-*`, `.changeset/config.json`, `.changeset/README.md`, `scripts/{check-changesets,check-exports,check-fresh-package,ensure-built,consumer-update}.ts`, `packages/brand-astro/exports.snapshot.txt`, root `package.json` (scripts only), `.github/workflows/*`.

**WS-CHROME**: `pa/components/{nav-bar,nav-bar-actions,nav-bar-menu,nav-bar-announcement,site-footer,footer-columns,footer-family,footer-socials,theme-init,theme-toggle,social-icon,newsletter-form,consent-banner}.astro`, `pa/components/footer-ui.ts`, `pa/blocks/sections/calm-footer.astro`, `pa/blocks/site/{site-head,site-layout,brand-dev-check}.astro`, `pa/paths.ts`, `pa/site.ts`, `pa/blocks/app/account/user-menu.astro`.

**WS-SECTIONS**: `pa/blocks/site/{container,section,page-intro,hero,hero-title,hero-lede,hero-note,hero-notes,hero-actions,site-page,back-link,empty-note,outline-card,big-numbers,kicker,summary-box}.astro`, `pa/blocks/sections/{section-head,accent-title,newsletter-band}.astro`, `pa/components/themed-image.astro`, `pa/blocks/app/states/empty-state.astro`, `pa/blocks/content/{legal-document,legal-page,legal-section,not-found-page,release-timeline-page,release-timeline,release-desk,kind-tag,contact-channels,faq-page,docs-reference}.astro`, `docs/app-blocks.md` (EmptyState section only).

**WS-CONTENT**: `pa/blocks/content/{post-header,post-article,post-meta,byline,post-list,post-card,post-contents,share-bar,share-icons.ts,topic-cards,magazine-index,blog-index,pull-quote,rich-blocks}.astro`, `pa/components/{picture-card,picture-grid}.astro`, `pa/blocks/site/prose.astro`.

**WS-RULES** (labels, kickers, lifecycle in everything not owned above): `pa/components/{release-loop,experience-rail,book,product-window,diagonal-hatch,dither-name,dot-field,dot-name,fit-wordmark,flow-steps,heat-field,line-art,live-bento-card,material-grid,material-text,pixel-name,project-rows,resolve-title,ring-field,scene,voxel-field,wash-glow,catalog-card,surface-tile}.astro`, `pa/blocks/sections/{personal-hero,book-steps,surface-bento,glass-band,dot-footer,heat-footer,material-footer,glyph-footer,hatch-footer,voxel-footer,brand-hero,catalog-section,commitment-cards,picture-section,product-hero,projects-section,steps-section}.astro`, `pa/blocks/site/{pricing-compare,pricing-card,pricing-page,contact-direct,cv-page,about-essay,topic-chips}.astro`, `pa/blocks/live/live-runtime.astro`, `pa/blocks/app/**` except `account/user-menu.astro` and `states/empty-state.astro`, `BRAND.md` (label/kicker wording, prose heading row).

**WS-SVELTE**: `packages/brand-svelte/src/lib/**` except `blocks/content/types.ts`.

**WS-WIRING**: `pa/{index.ts,types.ts,utils.ts}`, `packages/brand-astro/README.md`, `scripts/{pieces.json,pieces.schema.json}`, `scripts/check-parity.ts` (pending extension; after WS-PKG), `scripts/check-rules.ts` if not covered by brand-check, regenerated `packages/*/registry.json`, `boilerplates/astro-app/src/**` (pages, layouts, gallery anchors, site module), `apps/site/**` adoption, `docs/{content-blocks,kits,structure,assets,integration}.md`, `AGENTS.md`, `.changeset/*.md` (the release notes).

---

## 10. Full component shapes

Builders: the authoritative prop shapes for your pieces are below. Keep deprecated aliases noted.

### Vocabulary types

```ts
export type DateInput = Date | string
export type ImageMeta = { src: string; width: number; height: number; format?: string }
export type Picture = { src: string | ImageMeta; alt: string; width?: number; height?: number; lineArt?: boolean }
export type Link = { label: string; href: string; external?: boolean }
export type FooterLink = Link & { tag?: string }
export type FooterColumn = { title: string; links: readonly FooterLink[] }
export type NavChild = Link & { description?: string; icon?: unknown }
export type NavItem = { label: string; href?: string; match?: readonly string[]; children?: readonly NavChild[]; current?: boolean }
export type Placement = "both" | "desktop" | "phone"
export type NavCta = Link & { on?: Placement }
export type Social = { platform: SocialPlatform; href: string; label?: string; handle?: string; footer?: boolean }
export type Author = { name: string; href?: string; symbol?: string; avatar?: Picture; socials?: readonly Social[] }
export type Newsletter = { action: string; method?: "post" | "get"; mode?: "json" | "form"; page?: string; note?: string; rss?: string; rename?: Readonly<Record<string, string>> }
export type Width = "narrow" | "wide"
export type Layout = "stack" | "split" | "center"
export type Side = "start" | "end"
export type HeadingLevel = "h2" | "h3" | "p"
export type CategoryTone = "teal" | "purple" | "pink"
export type PostItem = { title: string; summary?: string; date: DateInput; updated?: DateInput; readingTime?: string; minutes?: number; topic?: string; tone?: Tone; href?: string; cover?: Picture; art?: LineArtKind; tags?: readonly string[]; number?: number }
export type TopicShelf = { topic: string; count: number; minutes?: number; latest?: string; tone?: Tone }
export type TocItem = { id: string; label: string; depth?: 2 | 3 }
export type Channel<Icon = unknown> = { name: string; summary?: string; note?: string /* deprecated */; href: string; platform?: SocialPlatform; icon?: Icon; handle?: string /* never rendered for mailto: */; oxide?: boolean }
```

`pa/types.ts` (WS-WIRING): re-exports vocabulary, `Site`, `SiteInput`, `SiteId`, `SocialPlatform`; `AstroPiece`, `ChannelIcon`, `Root<Tag, P> = P & Omit<HTMLAttributes<Tag>, keyof P | "children" | "slot">`. Until WS-WIRING lands, builders may define `Root` locally in their component or import from `#brand/types.ts` once it exists; WS-CORE creates `pa/types.ts` minimal (Root + re-exports) at the start of phase 1 so phase 2 can import it, and WS-WIRING extends it.

### Core helpers

- `toneFor(name, palette = categoryTones): CategoryTone` in `tones.ts` (hash on lowercased name), `categoryTones = ["teal","purple","pink"]`.
- `artFor(seed, kinds = postArtKinds): LineArtKind` in `motion/line-art.ts`.
- `formatDate(input, { month })`, `isoDate(input)` in new `format.ts` (hand-written month names, UTC); `app/format.ts` re-exports; `changelog.ts` `dateLabel` on top of it.
- `KIND_ORDER` adds Deprecated and Security in Keep-a-Changelog order; `KIND_TONE` moves to core.
- `tocFrom(headings, depths = [2,3]): TocItem[]` in `scroll-spy.ts`.
- `LegalDocument` type + `toLegalDocument` in `legal-page.ts`.
- `NotFoundPageData`: everything optional except `title`, `lede`.
- `consent.ts`: `CONSENT_KEY`, `readConsent`, `writeConsent` (dispatches `consent:change`), `onConsent(kind, run)`.
- `prose.css`: plain CSS on tokens under `[data-slot=prose]` (no @apply): spacing, h2/h3/h4 (1.75/1.3/1.075rem, medium, scroll-margin from `--nav-h`), anchor links, ring-marker bullets in `--primary`, ol, links with 45% underline, strong medium, inline code recipe, code-block/alert/data-table margins, `blockquote:not([data-slot])` as PullQuote ring style without italic, img rounded-xl + border, hr. Size modifiers via `[data-size=post|page|compact]`.

### Pieces (authoritative props)

```ts
// NavBar
{ currentPath?: string; links?: readonly NavItem[]; cta?: NavCta | false; secondary?: Link; github?: string | false;
  align?: "start" | "end"; variant?: "bar" | "floating" | "centered"; sticky?: boolean; toggle?: boolean;
  announcement?: NavAnnouncement | null; announcementKey?: string; wordmark?: string; maker?: string | false; href?: string;
  /** @deprecated */ site?: string }   // slots: start, end (extra alias), menu

// SiteFooter
{ variant?: "calm" | "columns" | "simple" | "minimal"; lede?: string; columns?: readonly FooterColumn[];
  newsletter?: Newsletter | false; socials?: readonly Social[]; family?: boolean; signature?: string | false; edit?: Link;
  /** @deprecated */ site?: string; tagline?: string; github?: string; x?: string; legal?: string; more?: boolean; size?: string }
  // slots: intro, stage, legal, end

// NewsletterForm
{ variant?: "inline" | "stacked"; config?: Newsletter; label?: string; submit?: string; value?: string; prefill?: boolean; uid?: string;
  messages?: Partial<Record<"invalid" | "captcha" | "sending" | "done" | "busy" | "failed" | "offline", string>> }   // slots: captcha, note

// ConsentBanner
{ kinds?: readonly { id: string; label: string; body: string }[]; policy?: string; title?: string; lede?: string;
  variant?: "card" | "bar"; floating?: boolean; storageKey?: string }

// SiteLayout
{ head: SiteHeadProps; path: string; rhythm?: "landing" | "page" | "flush"; nav?: Partial<NavBarProps> | false;
  footer?: Partial<SiteFooterProps> | false; theme?: "dark" | "light" }   // slots: head, banner, header, nav-end, footer, after

// Section
{ width?: "wide" | "narrow"; band?: "orange" | "gray"; title?: string; accent?: string; kicker?: string; lede?: string;
  layout?: Layout; more?: Link; rule?: boolean }   // slots: default, aside

// PageIntro
{ title: string; accent?: string; lede?: string; note?: string; size?: "title" | "headline" }   // slots: actions, default; title/lede slots deprecated

// Hero
{ title?: string; accent?: string; lede?: string; rings?: string | false; asideSize?: "half" | "wide" }   // slots: actions, note, aside, below

// SitePage
{ title: string; accent?: string; lede?: string; note?: string; size?: "title" | "headline"; layout?: "stack" | "split"; back?: Link }
  // slots: actions, aside, default (body), after

// BackLink { href: string; label: string }
// ThemedImage { image: Picture; loading?; fetchpriority?; sizes? }  ImageMeta src -> astro:assets <Image>; string -> <img src={site.link(src)}>
// NewsletterBand { title?: string; lede?: string; form?: boolean; subscribe?: Link | false; rss?: Link | false }  slot: actions
// EmptyState adds { as?: "h2" | "h3" | "p"; lede?: string }  (description deprecated)

// PostHeader
{ title: string; lede?: string; date: DateInput; updated?: DateInput; readingTime?: string; minutes?: number;
  topic?: string; tone?: Tone; topicHref?: (t: string) => string; author?: Author | false; tags?: readonly Link[];
  cover?: Picture; art?: LineArtKind; width?: "narrow" | "wide"; align?: "rail" | "start"; coverMode?: "frame" | "band";
  /** @deprecated */ summary?: string; layout?: "narrow" | "wide"; back?: Link /* ignored, removed */ }

// PostArticle
{ post: PostItem; url: string; toc?: readonly TocItem[]; author?: Author | false; tagHref?: (t: string) => string;
  header?: Pick<PostHeaderProps, "width" | "align" | "coverMode">; share?: boolean; back?: Link;
  related?: readonly PostItem[]; relatedTitle?: string; newsletter?: boolean;
  /** @deprecated */ intro?: string; tldr?: string; sections?: PostSection[]; quote?: unknown }
  // slots: default (body), before, after, related

// PostMeta { post: PostItem; topicHref?: (t: string) => string; tone?: deprecated fn }
// Byline { author?: Author; label?: string; /** @deprecated */ name?; symbol?; links? }
// PictureCard { title; summary?; meta?; tag?; href; image?: Picture; art?; as?: HeadingLevel; size?: "md" | "lg" | "xl" | "row"; layout?: "stack" | "split"; picture?: Side; more?; dek? deprecated }  slot: head
// PostList { posts: readonly PostItem[]; variant?: "cards" | "list" | "archive" | "rows" | "pictures"; lead?: boolean; columns?: 2 | 3; promote?: boolean; empty?: string; tone? deprecated }
// TopicCards { items: readonly TopicShelf[]; href?: (t: string) => string; size?: "md" | "sm"; value?: string; all?: string; tone? deprecated }
// PostContents adds { numbered?: boolean }
// ShareBar { url; title; variant?: "bar" | "tiles" | "rings" | "sentence"; networks?: readonly SocialPlatform[]; via?: string; label?: string; more?: string; hover?: "text" | "brand" }
// ContactChannels { channels: Channel<ChannelIcon>[]; note?: string; variant?: "list" | "cards"; cols?: 2 | 4 }
// LegalDocument { doc: LegalDocument; note?: string }  slots: aside, after
// NotFoundPage data: NotFoundPageData (title, lede required) plus prop art?: "dots" | "rings" | false
// ReleaseTimelinePage adds { bare?: boolean; latest?: boolean }
// Prose { size?: "post" | "page" | "compact"; copy?: boolean }
```

Label replacements (WS-RULES and owners): footer label -> `type.label`; footer tag -> `<Tag tone="orange">`; post-contents rail label, byline, legal "Contents"/"Questions", faq topics, rich-blocks caps title, pricing-compare heads, surface-bento, release-loop, experience-rail -> `type.label`; section-head kicker, topic-cards "Showing", magazine-index "Start here", contact-direct facts, glass-band, faq topic h2 -> `type.kicker`; legal-page kicker -> note under the lede; not-found-page kicker removed, hint -> `type.small`; cv-page kicker removed, labels/dates -> `type.label`/`type.small`; personal-hero role -> `type.lede`; pull-quote figcaption, product-window -> `type.small`; book / book-steps eyebrow -> sentence case, not mono; family footer status pills -> Tag + marker or `type.small`; picture-grid count -> `tabular-nums`; post-list row numbers -> `type.number`.

Lifecycle adoption (`mountEach` / `onPage` from `@hmziq/brand-core/page`): legal-page, faq-page, docs-reference, book-steps, book, verify-email, forgot-password-form, bulk-action-bar (Escape listener to top level), form-actions, release-timeline, post-contents (must), plus the motion components and app blocks listed in WS-RULES (should). nav-bar `restore()` -> `onPage` (WS-CHROME).
