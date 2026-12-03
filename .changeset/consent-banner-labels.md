---
"@hmziq/brand-astro": patch
"@hmziq/brand-svelte": patch
---

Feature: `ConsentBanner` takes `labels` (`decline`, `accept`, `choose`, `save`, `back`) for its button words, and `title={false}` leaves the heading out (the lede then names the banner for screen readers). Defaults are unchanged: "Cookies", "Only essential", "Accept all". The Svelte banner also takes `title` and `lede`.
