---
"@hmziq/brand-core": patch
"@hmziq/brand-svelte": patch
"@hmziq/brand-astro": patch
---

Feature: Astro `DocsNav` takes `query` and filters the pages on the server, like the Svelte one. Svelte `EmptyState` takes `as` and `lede`, like the Astro one. Svelte `FooterFamily` takes `sites`, like the Astro one. Svelte `LivePages` takes `wordmark`, like the Astro one. Svelte `NotFoundPage` takes `art` and `seed`, like the Astro one, so the dots show without a status. Svelte `LiveActivity` no longer sets its own `autoplay` default; it still plays, as the Astro one does. `DocsNav`, `DocsSearch`, `EmptyState`, `FooterFamily`, `LiveActivity`, `LivePages` and `NotFoundPage` take their props from `@hmziq/brand-core/props`.
