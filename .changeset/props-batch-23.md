---
"@hmziq/brand-core": patch
"@hmziq/brand-svelte": patch
"@hmziq/brand-astro": patch
---

Feature: Svelte `Hero` takes `title`, `accent`, `lede` and `rings` as strings, like the Astro one. Svelte `PageIntro` takes `title`, `accent`, `note` and `size`, like the Astro one. Svelte `ReleaseDesk` takes `latest`, like the Astro one. Svelte `SearchBox` takes `name`, like the Astro one. Svelte `TopicChips` treats `tone` as optional, like the Astro one. Svelte `MaterialFooter` and `VoxelFooter` default `href` and `legal` to the site config's, like the Astro ones, and no longer default `credit` to `true`. `Hero`, `MaterialFooter`, `ReleaseDesk`, `SearchBox`, `TopicChips`, `VoxelFooter`, `ConfirmAction` and `PageIntro` take their props from `@hmziq/brand-core/props`.
