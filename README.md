<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/logos/exports/hmziq/lockup.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/logos/exports/hmziq/lockup-light.svg" />
    <img src="./assets/logos/exports/hmziq/lockup.svg" alt="hmziq" height="56" />
  </picture>
</p>

<h1 align="center">hmziq brand</h1>

<p align="center">
  <a href="https://github.com/hmziqrs/brand/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/hmziqrs/brand/ci.yml?branch=master&style=flat-square&labelColor=0a0a0a&label=ci" alt="CI status" /></a>
  <a href="https://github.com/hmziqrs/brand/actions/workflows/publish.yml"><img src="https://img.shields.io/github/actions/workflow/status/hmziqrs/brand/publish.yml?style=flat-square&labelColor=0a0a0a&label=release" alt="Release status" /></a>
  <a href="https://www.npmjs.com/package/@hmziqrs/brand-core"><img src="https://img.shields.io/npm/v/@hmziqrs/brand-core?style=flat-square&labelColor=0a0a0a&color=f38230&label=npm" alt="npm version" /></a>
  <a href="https://brand.hmziq.rs"><img src="https://img.shields.io/badge/website-brand.hmziq.rs-f38230?style=flat-square&labelColor=0a0a0a" alt="Website: brand.hmziq.rs" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-free_for_personal_use-f38230?style=flat-square&labelColor=0a0a0a" alt="License: free for personal use" /></a>
</p>

<p align="center">
  <a href="https://svelte.dev"><img src="https://img.shields.io/badge/Svelte-5-f38230?style=flat-square&labelColor=0a0a0a&logo=svelte&logoColor=white" alt="Svelte 5" /></a>
  <a href="https://astro.build"><img src="https://img.shields.io/badge/Astro-7-f38230?style=flat-square&labelColor=0a0a0a&logo=astro&logoColor=white" alt="Astro 7" /></a>
  <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind_CSS-4.1%2B-f38230?style=flat-square&labelColor=0a0a0a&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4.1 or newer" /></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-6.0-f38230?style=flat-square&labelColor=0a0a0a&logo=typescript&logoColor=white" alt="TypeScript 6.0" /></a>
  <a href="https://bun.sh"><img src="https://img.shields.io/badge/Bun-1.5-f38230?style=flat-square&labelColor=0a0a0a&logo=bun&logoColor=white" alt="Bun 1.5" /></a>
</p>

<p align="center">
  <a href="https://brand.hmziq.rs"><b>Website</b></a> ·
  <a href="https://brand.hmziq.rs/docs/"><b>Docs</b></a> ·
  <a href="https://brand.hmziq.rs/recipe/"><b>Build your own</b></a> ·
  <a href="./CHANGELOG.md"><b>Changelog</b></a>
</p>

AI builds the same page for everyone. My color, font, rings and components are written down as a kit, so what it builds for me looks like mine. It includes design tokens, Svelte 5 and Astro components, a brand linter and starter apps.

## Without and with the kit

The same six made-up businesses, first as AI makes them for anyone, then built with the kit's rules and components.

<p align="center">
  <img src="./assets/readme/demo.gif" alt="Animation: six generic landing pages are wiped one by one into the versions built with the kit" width="100%" />
</p>

<table>
  <tr>
    <th width="50%">Without</th>
    <th width="50%">With</th>
  </tr>
  <tr>
    <td><img src="./assets/readme/before.webp" alt="Six generic landing pages with gradients, emoji cards and stock headlines, each in a different style" /></td>
    <td><img src="./assets/readme/after.webp" alt="The same six businesses sharing one orange, one font and ring artwork, with plain headlines" /></td>
  </tr>
</table>

## Quick start

```sh
bun add @hmziqrs/brand-core @hmziqrs/brand-astro    # or @hmziqrs/brand-svelte for SvelteKit
bun add -d @hmziqrs/brand-check
bunx hmziq-brand init
```

`init` writes `brand.config.ts`, `oxlint.config.ts` and `.oxfmtrc.json`. Add `--hook` for the Claude Code edit hook, or `--non-ui` to skip the UI rules. The [install guide](https://brand.hmziq.rs/docs/install/) covers the stylesheet setup.

> [!IMPORTANT]
> In a Bun workspace, set `linker = "hoisted"` under `[install]` in `bunfig.toml`. With the isolated linker, `astro check` can't see the kit's own dependencies (`tailwind-variants`, `@starwind-ui/astro`), and component props such as `size` and `variant` go missing.

## Packages

| Package                                              | What you get                                                                     |
| ---------------------------------------------------- | -------------------------------------------------------------------------------- |
| [`@hmziqrs/brand-core`](packages/brand-core)         | Framework-free tokens, recipes, logo and shared logic                            |
| [`@hmziqrs/brand-astro`](packages/brand-astro)       | Astro component kit                                                              |
| [`@hmziqrs/brand-svelte`](packages/brand-svelte)     | Svelte 5 component kit                                                           |
| [`@hmziqrs/brand-check`](packages/brand-check)       | The `hmziq-brand` command: `check`, `contrast`, `lint`, `fmt`, `init` and `hook` |
| [`@hmziqrs/brand-textures`](packages/brand-textures) | Optional shader poster textures                                                  |

Starter apps for [Astro](boilerplates/astro-app) and [SvelteKit](boilerplates/svelte-app) are in `boilerplates/`.

## License

Free for personal projects with a visible credit. Commercial use, or no credit, needs a paid license. See [LICENSE](./LICENSE).

<details>
<summary><b>Working on this repo</b></summary>

```sh
bun install
bun run check
```

The website is in `apps/site`, its Cloudflare Workers deployment in `apps/site-deploy`, and the private component catalog in `packages/brand-roster`.

### Release

1. Set the same new version in the five published packages and write the release in `CHANGELOG.md` in [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format: a `## [<version>] - YYYY-MM-DD` heading, an optional italic title line and `### Added` / `Changed` / `Fixed` lists. Move the `## [Unreleased]` items under it, add its compare link and point the `[Unreleased]` link at the new version.
2. Merge to `master`, then start the [Publish to NPM](.github/workflows/publish.yml) workflow from the Actions tab or with `gh workflow run publish.yml`.

The workflow runs `bun run check`, then publishes `brand-core`, `brand-textures`, `brand-check`, `brand-astro` and `brand-svelte` in that order with npm trusted publishing. It skips versions already on npm, tags each package as `<name>@<version>` and pushes the tags. Last, it starts the CI workflow on `master`, which updates the registries on GitHub Pages from the new release.

The release refuses a version with no `CHANGELOG.md` entry and ships the file in each package. The site renders it at `/changelog/`.

To pack without publishing, start the workflow with `dry_run` on, or run `bun run release:dry` locally.

### Repository standards

The workflow access, secret isolation and merge policy baseline used here and copied by other hmziq projects is [`.github/REPOSITORY_STANDARD.md`](.github/REPOSITORY_STANDARD.md).

</details>
