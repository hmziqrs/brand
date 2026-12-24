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

1. Set the same new version in the five published packages and write the release in `CHANGELOG.md` in [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format: a `## [<version>] - YYYY-MM-DD` heading, an optional italic title line and `### Added` / `Changed` / `Fixed` lists. Move the `## [Unreleased]` items under it, add its compare link and point the `[Unreleased]` link at the new version.
2. Merge to `master`, then start the [Publish to NPM](.github/workflows/publish.yml) workflow from the Actions tab or with `gh workflow run publish.yml`.

The workflow runs `bun run check`, then publishes `brand-core`, `brand-textures`, `brand-check`, `brand-astro` and `brand-svelte` in that order with npm trusted publishing. It skips versions already on npm, tags each package as `<name>@<version>` and pushes the tags. Last, it starts the CI workflow on `master`, which updates the registries on GitHub Pages from the new release.

The release refuses a version with no `CHANGELOG.md` entry and ships the file in each package. The site renders it at `/changelog/`.

To pack without publishing, start the workflow with `dry_run` on, or run `bun run release:dry` locally.

## Repository standards

The workflow access, secret isolation and merge policy baseline used here and copied by other hmziq projects is [`.github/REPOSITORY_STANDARD.md`](.github/REPOSITORY_STANDARD.md).
