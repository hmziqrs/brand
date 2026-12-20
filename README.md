<p align="left">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/logos/exports/hmziq/lockup.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/logos/exports/hmziq/lockup-light.svg" />
    <img src="./assets/logos/exports/hmziq/lockup.svg" alt="hmziq" height="40" />
  </picture>
</p>

# hmziq brand

Design system, Svelte and Astro component kits, brand linter, and starter templates for all hmziq projects.

- `packages/brand-core` — tokens (`theme.css` = `palette.css` + `system.css`), recipes, logo, and shared logic
- `packages/brand-textures` — shader textures, posters, and manifest
- `packages/brand-svelte` — Svelte 5 component kit
- `packages/brand-astro` — Astro component kit
- `packages/brand-check` — the brand rules as the `hmziq-brand` command, plus shared oxlint, oxfmt and tsconfig presets
- `packages/brand-roster` — private internal piece catalog, families, and docs metadata
- `apps/site` — brand website (`brand.hmziq.rs`)
- `apps/site-deploy` — Cloudflare Workers deployment wrapper for `brand.hmziq.rs`
- `boilerplates/` — Svelte and Astro starter apps

```sh
bun install
bun run check
```

## Install

```sh
bun add @hmziqrs/brand-core @hmziqrs/brand-astro    # or @hmziqrs/brand-svelte for SvelteKit
bun add -d @hmziqrs/brand-check
bunx hmziq-brand init
```

`@hmziqrs/brand-check` installs the `hmziq-brand` command: `check` (source and built pages), `contrast`, `lint`, `fmt`, `init` and `hook`. `init` writes `brand.config.ts`, `oxlint.config.ts` and `.oxfmtrc.json`; `--hook` adds the Claude Code edit hook, `--non-ui` skips the UI rules.

In a Bun workspace, set `linker = "hoisted"` under `[install]` in `bunfig.toml`. With the isolated linker, `astro check` can't see the kit's own dependencies (`tailwind-variants`, `@starwind-ui/astro`) from `node_modules/@hmziqrs/brand-astro`, and component props such as `size` and `variant` go missing.

## Release

```sh
bunx npm login
bun run release
git push --follow-tags
```

`bun run release` runs `bun run check`, publishes `brand-core`, `brand-textures`, `brand-check`, `brand-astro` and `brand-svelte` in that order (skipping versions already on npm) and tags each one as `<name>@<version>`. Bump the versions and write the release in `CHANGELOG.md` first in [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format (a `## [<version>] - YYYY-MM-DD` heading, an optional italic title line, `### Added` / `Changed` / `Fixed` lists; move the `## [Unreleased]` items under it and add its compare link); the release refuses a version with no entry, ships the file in each package, and the site renders it at `/changelog/`. `bun run release:dry` packs without publishing.

## Repository standards

The workflow access, secret isolation and merge policy baseline used here and copied by other hmziq projects is [`.github/REPOSITORY_STANDARD.md`](.github/REPOSITORY_STANDARD.md).
