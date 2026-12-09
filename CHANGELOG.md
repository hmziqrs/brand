# Changelog

Every release of the hmziq brand kit. `@hmziq/brand-core`, `@hmziq/brand-astro` and `@hmziq/brand-check` share one version and ship together. The site shows this file at [brand.hmziq.rs/changelog](https://brand.hmziq.rs/changelog/).

A release is a `## version` heading, a `YYYY-MM-DD · Title` line, then `### Added`, `### Changed`, `### Deprecated`, `### Removed`, `### Fixed` or `### Security` lists. A change a site has to act on starts with `Breaking:`, with a `Migrate:` sub-item; `brand()` prints those when a site moves up a version.

## 0.1.0

2026-12-09 · First release on npm

### Added

- `@hmziq/brand-core`, `@hmziq/brand-astro` and `@hmziq/brand-check` are on npm. Install them with `bun add` instead of a `vendor/brand` git submodule.
- `hmziq-brand`, the brand check's command: `bunx hmziq-brand check` runs the source rules on `src` and the page rules on `dist`.
- `@hmziq/brand-core/social-cards/parts`, `/settings` and `/signed`: the link-card renderers, so a site draws its own social cards.
- `@hmziq/brand-core/fonts/*`: the static Onest and JetBrains Mono files the social cards measure and render with.
- `parseChangelog` in `@hmziq/brand-core/changelog` reads a changelog written like this one into releases for `ReleaseTimelinePage`.
- This changelog, and its page on the brand site.

### Changed

- Breaking: the brand check's command is `hmziq-brand`, not `brand`.
  - Migrate: replace `bunx brand check` with `bunx hmziq-brand check` in scripts and CI.
- LinkedIn draws its mark from the social registry in footers, share bars, bylines and contact rows, instead of its written name.
- `@hmziq/brand-astro/integration` and `@hmziq/brand-check` load compiled JavaScript under Node and their TypeScript source under Bun.
- `@hmziq/brand-check` is an optional peer of `@hmziq/brand-astro`: install it to have `brand()` check built pages.

### Fixed

- A code block with no title bar kept its copy button over the first line of code. The button now sits on the page color with room kept at the end of the line, in Astro and Svelte, in `Prose` and `CodeBlock`.
- `brand()`'s check of built pages ignored the site's `brand.check` settings. It now skips the `exempt` globs and only warns for the `warn` rules, like `hmziq-brand check`.
- Registry items asked for `@hmziq/brand-core@0.0.0`, which was never published. They ask for the released version.
