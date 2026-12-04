---
"@hmziq/brand-core": patch
"@hmziq/brand-svelte": patch
"@hmziq/brand-astro": patch
---

Feature: Svelte `LegalSection` takes `headingId`, like the Astro one, and an empty `prefix` leaves the heading's slug bare. Svelte `LinkBar` takes `label`, like the Astro one, defaulting to the site's `strings.share.copy`. Svelte `FooterSocials` takes `links` as optional and renders no list without it. `FilterChip`, `FooterSocials`, `LegalSection`, `LinkBar` and `LiveNotification` take their props from `@hmziq/brand-core/props`.
