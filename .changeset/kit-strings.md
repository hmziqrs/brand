---
"@hmziq/brand-core": patch
"@hmziq/brand-astro": patch
"@hmziq/brand-svelte": patch
---

Feature: one overridable dictionary for every word the site pieces write on their own. `@hmziq/brand-core/strings` exports `KitStrings`, the English defaults `kitStrings`, `resolveStrings()`, `deepMerge()` and `fill()` for `{name}` holes. A site rewords or translates the chrome with `defineSite({ strings: { footer: { rss: "Feed" } } })`, a deep partial; props on a piece still win. The nav, theme toggle, footers, consent banner, newsletter form and band, post article, contents, byline, share bar, post list, legal pages, not-found page, changelog pieces, topic cards, magazine and blog indexes, FAQ, docs reference, code block and copy button read it, in both kits. The Svelte kit gets `setBrandSite(site)`, `brandSite()` and `brandStrings()` (from `site.ts`), so its pieces fall back to one site config too. BackLink's `label` is optional (default "Back"). Default wording is unchanged.
