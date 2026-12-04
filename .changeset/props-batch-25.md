---
"@hmziq/brand-core": patch
"@hmziq/brand-svelte": patch
"@hmziq/brand-astro": patch
---

Feature: Svelte `PictureCard` takes `summary`, `image`, `picture`, `loading` and `size="row"`, and defaults `as` to h3, like the Astro one. Svelte `PostHeader` takes `lede`, `width`, `align`, `minutes`, `topicHref`, `cover` and a function `tone`, and defaults `author` to the site author and `tags` to none, like the Astro one. Svelte `PostArticle` takes `toc` and `share`, defaults `contents` to `inline` and `author` to the site author, like the Astro one. Svelte `SiteHead` takes `canonical` and `icons`, and defaults `title`, `description` and `twitter` to the site config, like the Astro one. Svelte `NavBar` takes `wordmark`, `maker`, `align` and `toggle`, and defaults `href`, `cta` and `github` to the site config, like the Astro one. Svelte `CalmFooter` takes `wordmark`, `lede`, `family`, `signature`, `socials` as Social objects and `newsletter` as a boolean, like the Astro one. Svelte `SiteFooter` takes `lede`, `family`, `edit`, `href`, `note` and `rss`, and defaults `columns` to the site config's footer columns, like the Astro one. `PictureCard`, `PostHeader`, `PostArticle`, `SiteHead`, `NavBar`, `CalmFooter` and `SiteFooter` take their props from `@hmziq/brand-core/props`.
