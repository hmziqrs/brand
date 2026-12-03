---
"@hmziq/brand-core": patch
"@hmziq/brand-astro": patch
---

Feature: shader posters load by URL. Under the Astro integration, ShaderMaterial reads its poster from `data-poster-*` attributes and the integration copies only the textures the built pages name (`textures: "auto"`), or every texture when a route renders on demand; `textures: "all"` or a list adds more. Svelte and sites without the integration keep the eager poster module.
