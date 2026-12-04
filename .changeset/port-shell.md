---
"@hmziq/brand-core": patch
"@hmziq/brand-astro": patch
"@hmziq/brand-svelte": patch
---

Feature: Svelte gains `SitePage`, a port of the Astro one.
Feature: Svelte gains `SiteLayout`, the page shell: SiteHead, NavBar, `main` and SiteFooter. `<html>`, the head tags and the footer's `legal` slot stay Astro-only, since Svelte pages set those in their app shell and `<svelte:head>`.
Feature: Svelte gains `BrandDevCheck`, the dev-only console check of the brand rules.
