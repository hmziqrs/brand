---
"@hmziq/brand-astro": patch
---

Fix: `NotFoundPage` with `art="rings"` shows the rings beside the words from `lg` up only, so on a phone they no longer stack under the words; the hint stays with the words. A new `seed` prop picks what the rings are drawn from (default the site's id).
