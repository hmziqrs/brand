---
"@hmziq/brand-svelte": patch
---

Fix: Svelte `DocsSearch` has the `docs-search` slot, like the Astro one. Svelte `FaqPage` sits in `Section`s and shows its empty note per the Astro markup. Svelte `LegalSection` has the `legal-section` slot and Astro's heading classes. Svelte `MagazineIndex` renders every topic group hidden like Astro, with plain-link topic tags and the site's topic tones on its chips. Svelte `NotFoundPage` builds its intro from `PageIntro` and its next pages from `Section`. Svelte `PostContents` labels with a `p` and numbers the rail like Astro. Svelte `PostList` keeps its empty note in every variant, like Astro. Svelte `PullQuote` marks its oxide caption with `Marker`. Svelte `ReleaseDesk` has the `release-latest` slot and an always-present hidden empty line, like Astro.
