# hmziq brand

This repo holds three products:

- **Design kit**: [`packages/`](./packages/), the framework-free core, the Svelte and Astro kits and the brand rules.
- **Website**: [`apps/site/README.md`](./apps/site/README.md), brand.hmziq.rs, built from the Astro kit.
- **Boilerplate generator**: [`boilerplates/README.md`](./boilerplates/README.md), the starters and `bun run new-project`.

One brand kit that installs into every hmziq site and app. This repo holds the framework-free core of the brand, a Svelte kit, an Astro kit and two starter apps; [`docs/README.md`](./docs/README.md) is the master plan they were built from.

- **Core**: [`packages/brand-core/`](./packages/brand-core/), `@hmziq/brand-core`. Everything not tied to a framework: `theme.css` (Tailwind v4 + shadcn/ui tokens, dark by default, oxide orange as the brand color), color math and contrast, the logo recipe, ring art and 3D scenes, the Shiki code theme, the site config and an opt-in preset with the maker's own identity. Both kits import it; nothing else is shared by copy.
- **Docs**: [`BRAND.md`](./BRAND.md), the whole brand in one file for AI agents doing migrations and redesigns. Also served at `/BRAND.md` on the published Storybook. [`docs/README.md`](./docs/README.md) is the master plan; it also lists the agent skills required before working on a plan.
- **Explorations**: [`explorations/brand-directions.html`](./explorations/brand-directions.html), the playground where the signature and every page pattern were picked. Open it in a browser.
- **Assets**: [`assets/`](./assets/), the generated brand assets — per-site logos, icon packs and social images under `exports/`, rendered from core by `bun run render-assets` ([`docs/assets.md`](./docs/assets.md)) — plus [`assets/fonts/`](./assets/fonts/), the self-hosted fonts. Onest for everything people read, JetBrains Mono for code (both via Fontsource; the Storybook manager serves the Onest file directly).

## Layout

```text
brand/
├── packages/brand-core/   @hmziq/brand-core: theme.css and the other stylesheets at the package root,
│                          src/ compiled by tsup to dist/, one entry per package.json export
│                          (props contracts, site config, page lifecycle, colors, logo, rings, shaders)
├── packages/brand-svelte/ the Svelte kit (shadcn-svelte stock ui + brand pieces), its Storybook and registry
├── packages/brand-astro/  the Astro kit (Starwind stock ui + brand pieces), its brand() integration and registry
├── packages/brand-check/  the brand rules as a check: `brand check`, for sources and built pages
├── boilerplates/          svelte-app and astro-app, one starter per kit; both serve /kit/visual/<piece> for check:visual
├── apps/site/             the landing page, brand.hmziq.rs
├── assets/                generated brand assets: fonts, logos, icon packs, social images
├── docs/                  the master plan and its plan docs
├── packages/brand-roster/ the roster of every piece in both kits: pieces.json, its schema, markup-fixtures.json
├── scripts/               the gates and generators
├── explorations/          design explorations (brand-directions.html, marks); studio and agent-pilot are archived R&D, not workspaces
└── BRAND.md · README.md
```

Both kits import core and nothing else is shared by copy. `packages/brand-roster/pieces.json` names every piece, its file in each kit and its props contract in `@hmziq/brand-core/props`. `bun run check:parity` and `bun run check:markup` hold the kits to it inside `bun run check`. `bun run check:visual` (screenshots of `/kit/visual/<piece>` in both starters) and `bun run compare` need the dev servers up, so they are release-time tools, not gates.

The Svelte and Astro kits (`packages/brand-svelte`, `packages/brand-astro`) and the starters (`boilerplates/svelte-app`, `boilerplates/astro-app`) are built and in the workspace; [`docs/kits.md`](./docs/kits.md) is their plan.

## Run it

```bash
bun install
bun dev                  # landing page (apps/site) at http://localhost:4323
bun run storybook        # http://localhost:6007
```

Use the sun/moon switch in the Storybook toolbar to see light and dark.

Root commands. The build ones run through the workspace:

| Command | What it does |
| --- | --- |
| `bun dev` | The landing page (`apps/site`, brand.hmziq.rs) at http://localhost:4323 |
| `bun run storybook` | The Svelte kit's Storybook at http://localhost:6007 |
| `bun run build-storybook` | Static build of the Svelte kit's Storybook (the Pages site root) |
| `bun run build` | Production builds of core and both boilerplates (`svelte-app`, `astro-app`) |
| `bun run typecheck` | TypeScript across core and `scripts/` (`tsc`), plus `astro check` on the Astro kit (and `tsc` on its integration), the `astro-app` starter and `apps/site` |
| `bun run test` | Core's Vitest tests and brand-check's tests |
| `bun run check:assets` | Fails if the generated assets (logos, icon packs, social images) are out of date (`bun run render-assets` fixes them) |
| `bun run check:motion` | Fails if anything moves on hover, press or focus (brand rule) |
| `bun run check:colors` | Fails if custom components or pages use a color that isn't a theme token (hex, `bg-green-500`, `bg-white`…) |
| `bun run check:scale` | Fails on spacing that is not a whole 4px step, or text that is not a type token. Scans the kits, the boilerplates and core's `src` |
| `bun run check:neutral` | Fails when a file a consumer copies or imports names the kit's maker, or a built fresh site does |
| `bun run check:labels` | Flags mono or spaced-out uppercase labels in the kits, the boilerplates and `apps/site`, and self-tests the HTML rules |
| `bun run check:changesets` | Every pending changeset starts with `Breaking:`, `Feature:` or `Fix:` and has the matching bump (`.changeset/README.md`) |
| `bun run check:exports` | Fails when a kit or core export disappears without a `Breaking:` changeset. Runs in CI and at release, not part of `bun run check` |
| `bun run check:fresh-package` | Packs core, the Astro kit and brand-check, installs them in a new Astro site and builds one page. Fails if the build ships a texture. Part of `bun run check` |
| `bun run check:contrast` | Measures every text/background pair in `theme.css` in both modes; fails below WCAG AA |
| `bun run check:brand-kit` | Fails if the generated parts of `BRAND.md` (theme copy, colors, contrast) are out of date (`bun run brand-kit:sync` fixes it) |
| `bun run check:parity` | Fails on any piece missing from a kit without a decision, and on any shared piece without a props contract (`packages/brand-roster/pieces.json`) |
| `bun run check:markup` | Renders every shared piece in both kits from one fixture (`packages/brand-roster/markup-fixtures.json`) and fails when slots, roles, headings or text differ |
| `bun run check:kit` | The Svelte kit's check and the `svelte-app` starter's check. Part of `bun run check` |
| `bun run check:shader-posters` | Fails when the two shader poster modules in core differ from what `shader-posters-manifest.json` generates. Part of `bun run check` |
| `bun run check:visual` | Screenshots every shared piece in both starters at 360 and 1280 px, light and dark, and fails above 2% different pixels. Needs svelte-app (5173) and astro-app (4322) running; a release step, not part of `bun run check` |
| `bun run check:fresh-copy svelte` or `astro` | Runs `new-project` into a temp folder outside the repo and builds it. Release only, not part of `bun run check` |
| `bun run check:media` | Fails when the video and motion exports are stale against their inputs (`render:video` / `render:motion` fix them). Release only, not part of `bun run check` |
| `bun run check` | Everything above, plus lint, the kits' own checks (`check:kit`) and the registries' parity check |
| `bun run lint` | oxlint, over the whole repo |
| `bun run new-project <svelte\|astro> <folder>` | Copies a starter into a new folder and installs the kit there. `--static` drops the demo app; `--local` installs from this checkout |
| `bun run registry:generate` | Regenerates the Svelte and Astro registry items from the kits and `packages/brand-roster/pieces.json`. Run it after changing either; `check:parity` verifies them |
| `bun run registry:build` | Builds the Pages deploy from the registries into `dist/registries`. Pages gets the registries only after core's first release |
| `bun run compare <piece\|group\|all>` | Screenshots the Svelte story and the Astro gallery entry, light and dark at 360 and 1280 px, into `compare/`. Needs the four dev servers running |
| `bun run ensure-built` | Rebuilds core's `dist/` when its source changed. Runs inside `bun run test`; `--check` fails on a stale build instead |
| `bun run og-maker` | A local page for tuning the signed social card, drawn by the real renderer. `--covers` and `--port` set the folder and port |
| `bun run render:video` | Renders the intro and outro as 1920×1080 MP4s and the thumbnail from the Remotion sources in `assets/video/source` |
| `bun run render:motion` | Renders every ring preset as a 1920×1080 WebM and the ripple GIF. Each loop is seam-checked first |

## Use the kit in an Astro site

Point the integration at one site config and write two CSS lines; [`docs/integration.md`](./docs/integration.md) has the whole setup (package and copy mode, icons, theme, checks, updating):

```ts
// astro.config.ts
import brand from "@hmziq/brand-astro/integration";
export default defineConfig({ integrations: [brand({ site: "./src/site.ts" })] });
```

```ts
// src/site.ts
import { defineSite } from "@hmziq/brand-core/site";
export default defineSite({ id: "acme", url: "https://acme.example", name: "Acme" });
```

```css
@import "tailwindcss";
@import "#brand/styles/index.css";
```

The kit names no one by default: no author, socials or family of sites unless the config gives them. To adopt it as your own (identity, words, credit, color, fonts, icons), read ["Make it yours"](./docs/integration.md#make-it-yours). The footer shows a small credit line for the kit by default: keep it on for free personal use; `credit: false` is only for holders of a paid license, and commercial use needs a paid license either way (see License below).

## Use the theme in a site without a kit

Install the core package, the fonts and shadcn's base CSS in the site:

```bash
bun add @hmziq/brand-core @fontsource-variable/onest @fontsource-variable/jetbrains-mono tw-animate-css shadcn
```

Core is not on npm until its first release ([BRAND.md](./BRAND.md) says so), so this line works only after that. Install a packed tarball instead (`bun pm pack` in `packages/brand-core` makes one).

Then in the site's main stylesheet:

```css
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn/tailwind.css";
@import "@fontsource-variable/onest";
@import "@fontsource-variable/jetbrains-mono";
@import "@hmziq/brand-core/theme.css";
@source "../node_modules/@hmziq/brand-core/src";
```

The `@source` line makes Tailwind scan the core package: `tones.ts` there holds class names Tailwind has to see. Put `class="dark"` on `<html>` so dark is the default.

## Change the brand color

`--primary` points at `--orange` in both the `:root` (light) and `.dark` blocks of `packages/brand-core/theme.css`. Point it at another color (`var(--blue)`), or change the colors themselves in part 2 of the file. The ring, `chart-1`, the sidebar and code keywords follow. Every story updates on reload. Then run `bun run check:contrast` and `bun run brand-kit:sync`.

## Publish on GitHub Pages

The workflow in `.github/workflows/storybook.yml` runs `bun run check`, the builds (the website included) and the kit's Storybook on every push to `main` or `master`, then assembles one Pages site: the Svelte kit's Storybook at the root (serving `BRAND.md` and `APP-BLOCKS.md` there) and — once core has a released version — the registries under `/r/` and core's `theme.css`.

1. Create a GitHub repo and push this project.
2. In the repo: **Settings → Pages → Source: GitHub Actions**.
3. Push again (or run the workflow by hand). The site appears at `https://<user>.github.io/<repo>/`.

## License

The source is public so you can learn how a brand and its kit are built:
reading it, running it locally and building your own brand with the same ideas
is free for everyone. Using the kit itself is not: personal projects can use
it for free with a visible credit that names the kit and links to this
repository (the kit's `credit` site option renders it). Commercial use always
needs a paid license, and a paid license never needs the credit. Full terms in
[LICENSE](./LICENSE). The fonts and the adapted Starwind
and shadcn-svelte components keep their own licenses, listed in
[THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).

Copies taken while the repository was MIT licensed stay MIT for those copies.
