---
"@hmziq/brand-core": patch
"@hmziq/brand-svelte": patch
"@hmziq/brand-astro": patch
---

Fix: one overlay look and readable depth in dark mode. Dialogs, alert dialogs, menus, selects, popovers, hover cards and the command dialog all use rounded-overlay and shadow-overlay in both kits; shadow-overlay gets a deeper dark-mode value with a faint rim, and modal backdrops dim at 50% black. The footer signature wordmark keeps its tight leading and tracking again, so it no longer clips or grows a tall line box. Window traffic lights use the new yellow-fill color. The Svelte HeatFooter and DotFooter legal rows are sans text-sm like the Astro twins, FilterChip's clear button rounds its right corners, and FooterSocials renders repeated links without a duplicate-key crash.
