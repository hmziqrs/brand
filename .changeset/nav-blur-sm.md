---
"@hmziq/brand-astro": patch
"@hmziq/brand-svelte": patch
---

Fix: the sticky header's glass blurs less: `backdrop-blur-sm` (8px, was `md`, 12px). The pinned post band's strip matches, so the two still read as one bar. The Svelte NavBar now marks a sticky header with `data-sticky` and publishes `--nav-h`, like the Astro one, so anchors, sticky rails and the pinned post band clear it.
