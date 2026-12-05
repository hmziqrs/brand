# boilerplates — the starters and the project generator

Two starters hold the whole starting point for a new site. `bun run new-project` copies one of them,
names it, and installs the kit into it.

- `svelte-app`: SvelteKit with shadcn-svelte. The kit installs into `src/lib/brand` and is imported as `$brand`.
- `astro-app`: Astro. The kit installs into `src/components/brand` and is imported as `#brand/...`.

Every word in both starters is example copy. Each one's README lists its pages:
[svelte-app](svelte-app/README.md) and [astro-app](astro-app/README.md).

## The command

```sh
bun run new-project <svelte|astro> <folder> [flags]
```

Run it from the repo root. The folder must sit outside the repo, and must not exist or must be empty.

| Flag | What it does |
| --- | --- |
| `--name "My site"` | The project's name: the package name (lowercased, dashed), the icons, the site name in the copy (`src/site.ts` for astro, with its wordmark; `src/lib/example.ts` for svelte), and every `svelte-app` or `astro-app` in `src/`. Default: the folder's name. Quotes, backticks, backslashes, `$`, braces, angle brackets and newlines are rejected. |
| `--symbol Ms` | The two letters on the icons. Default: the first two letters of the name. Must be two characters. |
| `--static` | Plain files and no server. Drops the demo app, the live pages and the `/kit` gallery (see below). |
| `--local` | Installs from this checkout: core is packed into `vendor/` and the registries are built and served locally. The only way in until core is released. Can't be combined with `--registry`. |
| `--registry <url>` | Where the kit installs from. Default: `REGISTRY_BASE` in `scripts/registry-lib.ts`, `https://hmziqrs.github.io/brand`. |
| `--core <spec>` | The `@hmziq/brand-core` version to install. Default: `^` plus the version in `packages/brand-core/package.json`. A `file:` tarball is copied into `vendor/`. |
| `--no-install` | Stops before `bun install`, so the kit is not added. |
| `--keep-failed` | Keeps the folder when a step fails. By default a failed run removes the folder it created. |

## What a run does

The steps run in this order:

1. Checks, unless `--local` or `--no-install`: core must be on npm (unless `--core` is given), and
   `<registry>/r/<kind>/kit.json` must answer 200. If either fails, the run stops before it writes anything.
2. Copies the starter into the folder. It skips `node_modules`, `dist`, `build`, `.svelte-kit`, `.astro`,
   `storybook-static` and `tsconfig.tsbuildinfo`. Then it drops the check:visual harness, `src/routes/kit/visual` (svelte) or `src/pages/kit/visual` (astro).
3. Rewrites `package.json` (name, core spec, trusted `esbuild` and `sharp`), writes a new README, and
   renames the starter's name and site ids in `src/`.
4. Renders the icon pack with `scripts/assets/render-assets.ts` into `static/` (svelte) or `public/` (astro).
5. Wires the kit. Svelte points `vite.config.ts` at `src/lib/brand`. Astro maps `#brand/*` to
   `src/components/brand/*` and gives `astro.config.ts` a local `brand()`.
6. With `--static`, removes the server parts (see below).
7. Writes `components.json` for the shadcn CLI. With `--local` it points at the live registry again.
8. Runs `bun install`. With `--static`, svelte also adds `@sveltejs/adapter-static` to `devDependencies`.
9. Adds the kit from `<registry>/r/<kind>/kit.json` with the shadcn CLI (`shadcn-svelte add` for svelte,
   `shadcn add` for astro).
10. Astro only: runs `scripts/codemods/brand-imports.ts`, which turns the kit's `$brand/...` imports into
    `#brand/...` with the file extension, and writes `styles/sources.css`.

## What --static drops

- **astro-app**: `src/pages/app`, `src/pages/kit`, `src/pages/live`, `src/actions`, `src/components/app`,
  `src/components/kit` and `src/lib/app`. It drops `@astrojs/node`, sets `output: "static"`, and builds to `dist/`.
- **svelte-app**: `src/routes/app`, `src/routes/kit`, `src/routes/live`, `src/hooks.server.ts`, `src/lib/app` and the nine `auth-*`, `demo-*` and `settings-*` files in `src/lib`. It swaps
  `adapter-bun` for `adapter-static` with prerendering, and builds to `build/`.

Every copy drops the check:visual harness at `/kit/visual/[name]` (svelte `src/routes/kit/visual`,
astro `src/pages/kit/visual`), with or without `--static`.

## The fresh-copy check

```sh
bun run check:fresh-copy <svelte|astro> [--static] [--keep] [--core <spec>]
```

It builds the registries, runs `new-project` into a temp folder outside the repo with the registries
served locally, then runs `bun run build` and then `bun run check` (svelte) or `bun run typecheck` (astro).
With `--static` it also needs `build/index.html` or `dist/index.html`. `--keep` keeps the copy. Before core
is on npm it installs core from a local `bun pm pack` tarball.

This is a release step, not part of `bun run check`. A boilerplate, kit or core release happens only when
it passes (docs/kits.md, "Fresh-copy check").

## Registries and core

The default registry is `https://hmziqrs.github.io/brand`. A new project can't install from it until
core is released: publishing `brand-core` and both registries is the release step that comes first
(docs/README.md, step 4). Until then, start a project with `--local`.

## Using the kit in an existing site

A site that already exists doesn't need this generator. It can add the kit by package or by copy:
see [docs/integration.md](../docs/integration.md).
