# Changelog

Every release of the hmziq brand kit. `@hmziq/brand-core`, `@hmziq/brand-astro` and `@hmziq/brand-check` share one version and ship together. The site shows this file at [brand.hmziq.rs/changelog](https://brand.hmziq.rs/changelog/).

The format is [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the versions follow [Semantic Versioning](https://semver.org/). Each release is a `## [version] - YYYY-MM-DD` heading, an optional one-line title in italics, then `### Added`, `### Changed`, `### Deprecated`, `### Removed`, `### Fixed` or `### Security` lists. Changes waiting for the next release go under `## [Unreleased]`. A change a site has to act on starts with `**Breaking:**` and has a `Migrate:` sub-item; `brand()` prints those when a site moves up a version.

## [Unreleased]

## [0.1.0] - 2026-12-09

_First release on npm_

### Added

- `@hmziq/brand-core`, `@hmziq/brand-astro` and `@hmziq/brand-check` are on npm. Install them with `bun add` instead of a `vendor/brand` git submodule.
- `hmziq-brand`, the brand check's command: `bunx hmziq-brand check` runs the source rules on `src` and the page rules on `dist`.
- `@hmziq/brand-core/social-cards/parts`, `/settings` and `/signed`: the link-card renderers, so a site draws its own social cards.
- `@hmziq/brand-core/fonts/*`: the static Onest and JetBrains Mono files the social cards measure and render with.
- A changelog any project can keep: write `CHANGELOG.md` in Keep a Changelog format, like this one, and `<ReleaseTimelinePage {...changelogPage(markdown)} />` renders it, newest release open, with counts, search and kind filters once there are two releases. `parseChangelog` (which skips `[Unreleased]` and the link references), `unreleasedChanges`, `hasRelease`, `changelogPage` and `changelogSummary` (the latest version and the totals, for footers and link cards) are in `@hmziq/brand-core/changelog`, for Astro and Svelte alike.
- This changelog and its page on the brand site. The Astro and SvelteKit boilerplates start with a `CHANGELOG.md` behind their changelog page, announcement bar and footer version.

### Changed

- **Breaking:** the brand check's command is `hmziq-brand`, not `brand`.
  - Migrate: replace `bunx brand check` with `bunx hmziq-brand check` in scripts and CI.
- LinkedIn draws its mark from the social registry in footers, share bars, bylines and contact rows, instead of its written name.
- `@hmziq/brand-astro/integration` and `@hmziq/brand-check` load compiled JavaScript under Node and their TypeScript source under Bun.
- `@hmziq/brand-check` is an optional peer of `@hmziq/brand-astro`: install it to have `brand()` check built pages.

### Fixed

- A code block with no title bar kept its copy button over the first line of code. The button now sits on the page color with room kept at the end of the line, in Astro and Svelte, in `Prose` and `CodeBlock`.
- `brand()`'s check of built pages ignored the site's `brand.check` settings. It now skips the `exempt` globs and only warns for the `warn` rules, like `hmziq-brand check`.
- Registry items asked for `@hmziq/brand-core@0.0.0`, which was never published. They ask for the released version.

[Unreleased]: https://github.com/hmziqrs/brand/compare/@hmziq/brand-core@0.1.0...HEAD
[0.1.0]: https://github.com/hmziqrs/brand/releases/tag/@hmziq/brand-core@0.1.0
