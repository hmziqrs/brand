---
"@hmziq/brand-core": patch
"@hmziq/brand-astro": patch
---

Feature: `SiteHeadProps` and `NavBarProps` in `@hmziq/brand-core/props` hold the head's page fields, `image`, `xImage`, `theme`, `pathname` and `base`, and the nav's `links` and `currentPath`, for both kits. The image type `SiteHeadImage` lives in `@hmziq/brand-core/data`. Astro's `SiteHead` takes `pathname` and `base` as overrides of the URL and base it reads, and its `NavBar` takes `links` and `currentPath` from the shared type.
