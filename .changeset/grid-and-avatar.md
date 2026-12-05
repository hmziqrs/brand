---
"@hmziq/brand-core": patch
"@hmziq/brand-svelte": patch
---

Fix: `iconSize` in `@hmziq/brand-core/recipes` sits on the 4px grid: `logo` is `size-4` and `tile` is `size-5`. Svelte `PersonCard` builds its avatar on the stock avatar again, dropping the stock border so it still matches the Astro one.
