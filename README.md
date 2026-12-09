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

## Release

```sh
bunx npm login
bun run release
git push --follow-tags
```

`bun run release` runs `bun run check`, publishes `brand-core`, `brand-check` and `brand-astro` in that order (skipping versions already on npm) and tags each one as `<name>@<version>`. Bump the versions first; `bun run release:dry` packs without publishing.
