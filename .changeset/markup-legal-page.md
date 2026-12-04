---
"@hmziq/brand-svelte": minor
---

Breaking: Svelte `LegalPage` renders through the new Svelte `LegalDocument`, like the Astro one: every document's article and rail are in the DOM, the ones not shown are hidden, and the tabs and the swap button sit in the same slots.

Migrate:
- Svelte `LegalPage` styled through its old layout (`LineTabs` and `Toc`): restyle the page from the Astro markup. The tabs are `Button`s in a `nav`, and the contents rail is `PostContents` with `variant="rail"`. Remove any `LineTabs` or `Toc` override you had in the site.
