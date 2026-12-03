---
"@hmziq/brand-core": minor
"@hmziq/brand-astro": minor
---

Breaking: shader textures are served from `<base>_brand/textures/` instead of `<base>_hmziq/textures/`. The folder is configurable: `brand({ texturesPath })` in the Astro integration, `brandTextures({ path })` in core's Vite plugin (it sets the `__BRAND_TEXTURES_PATH__` define the URL-only poster module reads). `texturesInText()` takes the folder as a third argument and `texturesFolder()` normalizes one.

Migrate:
- Nothing to do for a site on the integration or `brandTextures()`: rebuild and the new folder is written.
- Update any rule outside the kit that names `_hmziq/textures/` (cache headers, a CDN rule, a `_headers` file) to `_brand/textures/`, or keep the old URLs with `brand({ texturesPath: "_hmziq/textures/" })`.
