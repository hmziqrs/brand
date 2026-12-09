<p align="left">
  <img src="./assets/logos/exports/hmziq/lockup.svg" alt="hmziq" height="40" />
</p>

# hmziq brand

Design system, Svelte and Astro component kits, brand linter, and starter templates for all hmziq projects.

- `packages/brand-core` — tokens (`theme.css`), recipes, logo, and shared logic
- `packages/brand-svelte` — Svelte 5 component kit
- `packages/brand-astro` — Astro component kit
- `packages/brand-check` — Tailwind & CSS token linter
- `apps/site` — brand website (`brand.hmziq.rs`)
- `boilerplates/` — Svelte and Astro starter apps

```sh
bun install
bun run check
```

## Install

```sh
bun add @hmziq/brand-core @hmziq/brand-astro
bun add -d @hmziq/brand-check
```

`@hmziq/brand-check` installs the `hmziq-brand` command (`bunx hmziq-brand check`). `@hmziq/brand-svelte` is not on npm; take its pieces from the registry.

In a Bun workspace, set `linker = "hoisted"` under `[install]` in `bunfig.toml`. With the isolated linker, `astro check` can't see the kit's own dependencies (`tailwind-variants`, `@starwind-ui/astro`) from `node_modules/@hmziq/brand-astro`, and component props such as `size` and `variant` go missing.

## Release

```sh
bunx npm login
bun run release
git push --follow-tags
```

`bun run release` runs `bun run check`, publishes `brand-core`, `brand-check` and `brand-astro` in that order (skipping versions already on npm) and tags each one as `<name>@<version>`. Bump the versions and write the release in `CHANGELOG.md` first in [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format (a `## [<version>] - YYYY-MM-DD` heading, an optional italic title line, `### Added` / `Changed` / `Fixed` lists; move the `## [Unreleased]` items under it and add its compare link); the release refuses a version with no entry, ships the file in each package, and the site renders it at `/changelog/`. `bun run release:dry` packs without publishing.
