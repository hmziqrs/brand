---
"@hmziq/brand-astro": minor
"@hmziq/brand-core": minor
---

Breaking: Astro sites run the kit through one integration and one site config. `brand({ site: "./src/site.ts" })` from `@hmziq/brand-astro/integration` adds Tailwind when it is missing, core's four rehype plugins (Astro's highlighter off), `noExternal` for core, the Tailwind `@source` list of only the kit files the site uses, the site config as `virtual:hmziq/site`, the site's `base`, the icon pack routes, shader textures and a check of the built pages. The site config is a module whose default export is `defineSite({...})` from `@hmziq/brand-core/site`: id, url, name, nav, cta, footer, socials, author, newsletter, topics, og images, icons and theme. Kit pieces read their defaults from it (`import { site } from "#brand/site.ts"`); props always win. Pieces that read it (SiteHead, NavBar, SiteFooter, PostArticle and the rest) need the integration, or core's `brandSite()` Vite plugin in copy mode and SvelteKit.

Migrate:
- Write `src/site.ts`: `export default defineSite({ id: "<roster id>", url: "https://<host>", nav: [...], footer: { columns: [...] }, socials: [...] })`.
- In `astro.config.ts`, add `integrations: [brand({ site: "./src/site.ts" })]` and remove what it now does: the `@tailwindcss/vite` plugin, the brand rehype plugins and `syntaxHighlight` setting, `ssr.noExternal` for `@hmziq/brand-core`, and `base` when it matches `basePath` (a `base` that differs from the site config is an error).
- Replace the site stylesheet's brand lines (tw-animate-css, the fontsource imports, `@hmziq/brand-core/theme.css`, the kit's `kit.css` and every `@source` line) with `@import "tailwindcss";` and `@import "#brand/styles/index.css";`. Pass `fonts: false` to keep your own font imports.
- Delete per-page props that only repeated the config (`site="..."`, `maker`, nav links, footer columns) once the config holds them.
- See docs/integration.md for copy mode and every option.
