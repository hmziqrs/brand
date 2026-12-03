---
"@hmziq/brand-core": patch
"@hmziq/brand-astro": patch
---

Feature: the icon pack serves itself. Core ships each roster site's pack under `@hmziq/brand-core/icons/<id>/`, bare marks gain `favicon-light.svg` (SiteHead swaps it in on light pages), and `site.webmanifest` lists icons by relative path so the pack works under any base. The Astro integration serves the pack at the site base with the manifest's name and scope from the site config; `icons: { dir }` in the site config serves a site's own pack, and `icons: false` serves none. A file that is also in `public/` wins and the integration warns, so delete the copied icons from `public/` to use the pack.
