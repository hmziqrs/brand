---
"@hmziq/brand-astro": patch
"@hmziq/brand-svelte": patch
---

Feature: `SiteHead` writes `twitter:creator` from the author's X account in the site config (`author.socials`, a handle or a profile URL), next to `twitter:site`; a page's `head.twitter` still overrides both. The Svelte SiteHead takes `twitter={{ site, creator }}`.
