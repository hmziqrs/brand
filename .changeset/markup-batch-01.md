---
"@hmziq/brand-svelte": patch
---

Fix: Svelte `CollectionToolbar` keeps its clear-search button and busy status in the markup and hides them with CSS, like the Astro one. Svelte `FilterChip` always renders its "Nothing matches." line, hidden until nothing matches. Svelte `BulkActionBar` renders "Select all" whenever a total is set, hidden once every row is chosen.
