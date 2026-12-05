---
"@hmziq/brand-astro": patch
"@hmziq/brand-svelte": patch
---

Fix: the site header is `h-14` (was `h-19`), `--nav-h` 3.5rem, so it takes less room, most of all on phones. The pinned post band's title strip is 2.75rem (was 3.5rem). Once the band scrolls away with the end of the post, the sticky nav takes its own glass back; before, it stayed clear over the rest of the page.
