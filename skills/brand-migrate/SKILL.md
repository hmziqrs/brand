---
name: brand-migrate
description: Autonomous checklist and procedure for migrating any Astro or SvelteKit repository onto the @hmziqrs/brand-* design system, checker, and Cloudflare Workers deploy setup.
---

# Migrate a Repository to `@hmziqrs/brand`

Migrate an existing Astro or SvelteKit project onto `@hmziqrs/brand-core`, `@hmziqrs/brand-astro` or `@hmziqrs/brand-svelte`, and `@hmziqrs/brand-check` without workarounds or skipped checks.

## 1. Runtime & Packages

- **Bun only:** `bun install`, `bun add`, `bun run`, `bunx`. Never `npm`, `npx`, `yarn`, `pnpm`, or `node`.
- **Node floor:** `.nvmrc` at `22.18+` for Node type stripping (`brand.config.ts`, `oxlint.config.ts`), or `22.23+` for `cf` deploys (kits declare `>=22.12`).
- **Matched versions:** pin `@hmziqrs/brand-core`, `@hmziqrs/brand-astro` (or `@hmziqrs/brand-svelte`), and `@hmziqrs/brand-check` (devDependency) to one version (workspace `catalog` in monorepos). Install `@hmziqrs/brand-textures` only if using shader textures.
- **Icons and fonts on demand:** import the 41 built-in glyphs from `@hmziqrs/brand-core/brand-icons`; install `simple-icons` only if extra company logos are needed. SvelteKit apps install `@fontsource-variable/onest`, `@fontsource-variable/jetbrains-mono`, and `@fontsource-variable/noto-sans-arabic` directly as needed (`@hmziqrs/brand-svelte` only bundles `@fontsource/doto`).
- **Astro imports:** map `"#brand/*": "@hmziqrs/brand-astro/*"` in `package.json` `imports`.
- **Cleanup:** remove `daisyui`, `tailwind.config.*`, `@astrojs/tailwind`, and hand-rolled `public/favicon*` / `public/site.webmanifest`. Never edit `node_modules/@hmziqrs`; fix kit gaps in `hmziqrs/brand`.

## 2. Config & Tooling

- **`site.ts` (`defineSite`):** identity, `lang`, `url`, `basePath`, `nav`, `footer`, `socials`, `newsletter`, `feeds`, `og`, `icons: true`, `firebase`, `contactEmail`, and `sitemap: "/sitemap.xml"`. Use Paraglide message packs or component `labels` props for copy overrides.
- **`astro.config.ts`:** wire `brand({ site: "./src/site.ts", check: "error" })`; keep dev-only tools (e.g. `og-lab`) outside `src/` via `brand({ extensions: [...] })`.
- **`brand.config.ts`:** `web` scope (`paths`, `html: "dist"`, `stylesheet`, `profile: "hmziq"`, `enable: ["comments"]`) and `repo` scope for `["comments", "suppressions"]`.
- **Lint, format, types:** extend `@hmziqrs/brand-check/oxlint` + `oxlint/type-aware` in `oxlint.config.ts`, `@hmziqrs/brand-check/oxfmt.json` (print width 120; repeat preset keys for editors) in `.oxfmtrc.json`, and `@hmziqrs/brand-check/tsconfig.strict.json` in `tsconfig.json`.
- **Scripts:** `lint` (`hmziq-brand lint`), `fmt` (`hmziq-brand fmt`), `fmt:check` (`hmziq-brand fmt --check`), `brand:check` (`hmziq-brand check --compact`), `brand:check:source` (`hmziq-brand check --no-html --compact`), `doctor` (`hmziq-brand doctor`), `check-types`, `test`.

## 3. Stylesheet & Tokens

- Tailwind v4 CSS only. Astro: `@import "tailwindcss";` + `@import "#brand/styles/index.css";`. SvelteKit: `@import "tailwindcss";`, `@import "tw-animate-css";`, `@import "@hmziqrs/brand-core/theme.css";`, `@import "@hmziqrs/brand-svelte/styles/sources.css";`. Use `@source not` to exclude non-markup data or `.d.ts` folders from scanning.
- Follow `skills/brand-ui/SKILL.md` §2 for tokens, radii, concentric nesting, and zero motion; remove legacy `base-*` classes.
- Default dark mode (`<html class="dark">`); light mode must work cleanly.

## 4. Migration-Specific UI Rules

Load `skills/brand-ui/SKILL.md` for shared discovery, import, token, motion, `above-h1`, `footer-form`, `duplicate-lede`, i18n, and comment rules. Additionally:

- **Footer:** keep `signature: false` (default). Put subscribe forms in `<NewsletterBand />` or `/newsletter/`, never `SiteFooter`.
- **Visible ledes:** omit on `SitePage` and `LegalDocument` (`About`, `Contact`, `Categories`, `Tags`, `Changelog`, `Newsletter`, `Unsubscribe`, `Privacy`, `Terms`); keep descriptions in `<head>` meta. Use visible ledes on editorial articles (`PostArticle`, newsletter issues) and error/status pages (`404`, `500`).
- **Containers:** one `Container size="wide"` per section, aligned to header/footer; never nest. Put `max-w-[46rem]` on text elements, not page wrappers.
- **Full-page embeds** (e.g. `/api-docs`): use `min-height`, never fixed `100vh`, so `SiteFooter` never overlaps overflow.
- **URLs & SEO:** match internal links to trailing-slash canonical URLs; render `og` cards via `@hmziqrs/brand-core/social/*` + bundled fonts; exclude drafts from production builds.
- **Changelog:** single root `CHANGELOG.md` (Keep a Changelog) via `changelogPage` (`@hmziqrs/brand-core/changelog`), driving the footer badge and CI release deploys.

## 5. Deployment (Cloudflare Workers)

- Static assets-only Workers via `cf` (`cloudflare.config.ts`: `compatibilityDate: "2026-11-01"`, `previewUrls: true`, `htmlHandling: "force-trailing-slash"`, `notFoundHandling: "404-page"`; `domains` + `workersDev: false` with custom domain, else `workersDev: true`). Scripts: `deploy`, `deploy:preview` (`cf previews deploy`), `deploy:dry` (`cf deploy --dry-run`). Needs Node 22.23+, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.
- `_redirects`: explicit status on every rule; rules run before assets. 301 `/sitemap-index.xml` and `/sitemap-0.xml` to `/sitemap.xml`.
- `_headers`: CSP, HSTS, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` (`X-Robots-Tag: noindex` on staging only). Separate blocks from `/*`: immutable `/_astro/*` and `/_app/immutable/*`, revalidate `version.json` (SvelteKit), `86400` stale-while-revalidate for og/covers/fonts/media, `3600` for manifest/robots/sitemap/feed/llms, `/*.md` as `text/markdown`. CSP allows Firebase Analytics (`www.gstatic.com` scripts with `'unsafe-inline'`; `www.googleapis.com`, `firebaseinstallations.googleapis.com`, `www.google-analytics.com` connects; `www.google-analytics.com` images).
- **Analytics:** disclosed by default, mounted by `SiteLayout`. Configure via `site.ts` (`firebase`) or `.env.example` (`PUBLIC_ANALYTICS`, seven `PUBLIC_FIREBASE_*` keys, `PUBLIC_TURNSTILE_SITEKEY`); opt out with `PUBLIC_ANALYTICS=false` or `firebase: false`. Never mount page-local analytics.
- **Infra:** `/sitemap.xml` (no raw/media/token paths, linked in `<head>`), `robots.txt` naming it, `/feed.xml`, per-page OG images, markdown/text twins, `/llms.txt`, and `404.html`.
- **New projects:** `bun run new-project <svelte|astro> <folder>` (`--url`, `--domain`, `--worker`, `--redirects-file`, `--no-install`) scaffolds a static site and runs `hmziq-brand init`.
- **Standard pages:** use `standardLegalDocs`, `standardContactPage`, `standardNotFoundPage`, `standardFaqIntro` with `pagesMessages`; keep project strings in `messages/`. Remove pricing and its links when unused.
- **Pages cutover:** detach custom domain, delete leftover `CNAME` (`cf dns records delete`), deploy Worker, delete Pages project (`cf pages delete`).

## 6. Repository & Workflow Security

Follow `.github/REPOSITORY_STANDARD.md` for merge strategy, trigger trust boundaries, fork approval, Actions allowlist, default-branch environments and secrets, artifact verification, and passing event fields via `env:`.

## 7. Verification Gate

1. `bun run lint`
2. `bun run fmt:check`
3. Production build (`astro build` / `vite build`)
4. `bun run brand:check` (source and built HTML)
5. `bun run check-types`
6. `bun run test`
7. Visual check (dark and light, desktop and mobile)
8. Clean git status, no leftover branches or temp files
