---
"@hmziq/brand-core": patch
"@hmziq/brand-svelte": patch
"@hmziq/brand-astro": patch
---

Feature: Astro `ReleaseFilters` takes `kind`, `query` and `open`, like the Svelte one. Svelte `ReleaseTimelinePage` takes `latest`, like the Astro one. Svelte `ShareBar` takes `more`, like the Astro one. Svelte `TopicCards` takes `href` and `size`, like the Astro one. Svelte `ConsentBanner` takes `floating` (fixed over the page by default, like the Astro one), and its default `kinds` and `policy` now match the Astro ones. `ReleaseFilters`, `ReleaseTimelinePage`, `ShareBar`, `SkeletonSettings`, `TopicCards`, `ConsentBanner` and `PostList` take their props from `@hmziq/brand-core/props`.
