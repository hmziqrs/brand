---
"@hmziq/brand-svelte": minor
---

Breaking: Svelte's `SiteHead` renders the same head as Astro's, from core's `headTags()`: the theme runtime (`ThemeInit`), `image` and `xImage` as objects with og:image width, height and alt, the page fields (`type`, article fields, `robots`, `locale`, `feeds`, `structuredData`) and the `pathname` and `base` inputs. Its default `card` is `summary` when no X image is set, and its default `og:image` is the site config's `og.image` (no more `{origin}/og.png`). Svelte's `NavBar` defaults `links` to the site config's nav (it was `[]`), marks the current link from `currentPath` like Astro, and types `links` with core's `NavItem`; `menu` stays as a deprecated alias.

Migrate:
- Svelte `NavBar` with no `links`: it now shows the site config's nav. Pass `links={[]}` to keep the old empty header.
- Svelte `SiteHead`: pass `card="summary_large_image"` where the X card should stay large without an X image. Set `og` in `defineSite` (or pass `image`) where the share image came from `{origin}/og.png`.
- Svelte `NavBar` on a page without a site URL: pass `currentPath={page.url.pathname}` so the current link is marked.
- Svelte `SiteHead` on a sub-path app: pass `base` and `pathname` from `$app/paths` and `page.url`.
- Svelte `SiteHead` now renders the theme runtime by default. Pass `theme={false}` where the app already installs it, or the page gets two.
