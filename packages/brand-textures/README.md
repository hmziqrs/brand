<p align="center">
  <a href="https://brand.hmziq.rs">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/hmziqrs/brand/master/assets/logos/exports/hmziq/lockup.svg" />
      <img src="https://raw.githubusercontent.com/hmziqrs/brand/master/assets/logos/exports/hmziq/lockup-light.svg" alt="hmziq" height="48" />
    </picture>
  </a>
</p>

<h1 align="center">@hmziqrs/brand-textures</h1>

<p align="center">
  <a href="https://www.npmjs.com/package/@hmziqrs/brand-textures"><img src="https://img.shields.io/npm/v/@hmziqrs/brand-textures?style=flat-square&labelColor=0a0a0a&color=f38230&label=npm" alt="npm version" /></a>
  <a href="https://github.com/hmziqrs/brand/blob/master/LICENSE"><img src="https://img.shields.io/badge/license-free_for_personal_use-f38230?style=flat-square&labelColor=0a0a0a" alt="License: free for personal use" /></a>
</p>

<p align="center">
  <a href="https://brand.hmziq.rs"><b>Website</b></a> ·
  <a href="https://brand.hmziq.rs/docs/"><b>Docs</b></a> ·
  <a href="https://github.com/hmziqrs/brand"><b>GitHub</b></a> ·
  <a href="https://github.com/hmziqrs/brand/blob/master/CHANGELOG.md"><b>Changelog</b></a>
</p>

Pre-rendered WebP shader poster textures and manifest for `@hmziqrs/brand-core`. Optional for consumers: install it when you serve static shader posters or use `brandTextures()` from `@hmziqrs/brand-core/vite`.

## Exports

- `./shader-textures/*` — 480px and 960px WebP textures per preset.
- `./posters` — Vite `?url` map (`shaderPosters`) for eager bundling.
- `./manifest` — `shader-posters-manifest.json` with preset IDs and SHA-256 hashes.

See [LICENSE](./LICENSE).
