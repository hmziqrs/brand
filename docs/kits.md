# Kits, boilerplates and publishing

**Part of the [master plan](./README.md). Work items 2, 3 and 4.** Starts after [structure.md](./structure.md).

**Updated 2026-10-09:** the React lab (`apps/lab`) is deleted, the port having finished. Lab mentions below are historical. The Svelte kit's Storybook is the piece reference; `bun run compare` shoots it against the Astro gallery and the two boilerplates.

This plan builds the Svelte kit and the Astro kit, and their two boilerplates, then puts them where other repos can install them. Each kit is built on the component library its sites already use:

- **SvelteKit sites use shadcn-svelte** (Bits UI).
- **Astro sites use Starwind UI**, an Astro-native library in the style of shadcn.

The two kits are separate ports of the lab's React pieces. Neither depends on the other; both share `@hmziq/brand-core`. Content-page blocks ([content-blocks.md](./content-blocks.md)) come later, on top of this foundation. App blocks ([app-blocks.md](./app-blocks.md)) exist in the Svelte kit only.

## The two kits

| | brand-svelte | brand-astro |
| --- | --- | --- |
| Base components | shadcn-svelte (Bits UI) | Starwind UI |
| Component files | `.svelte` (Svelte 5) | `.astro` |
| Interaction | Svelte state | Starwind's own way (its component scripts or `@starwind-ui/runtime`, whichever the installed version uses) |
| Brand pieces (BRAND.md section 9) | Wordmark, Mark, Marker, Rings, CornerRings, BandArcs, RingGauge, Scene, Tag, IconTile, Notice, CodeBlock, CodeLines, CopyButton, CommandBar, TerminalWindow, Segmented, Question, Toc, DataTable, BrandIcon | The same |
| Site blocks | Hero and its parts, PageIntro, OutlineCard, and a new SiteHead | The same, plus a page layout (`SiteLayout`) |
| Content pieces | Prose, Bullets, CheckList, LinkBar, SummaryBox, BigNumbers, SearchBox, TopicChips, EmptyNote | The same |
| Previewed in | Its own Storybook | A `/kit` gallery in `astro-app` |
| Matched against | — (the reference) | The Svelte kit's Storybook |

**SiteHead** is new (the lab was a single-page app, so it had none). It renders the page head for one site: title, description, canonical URL, OG and X tags, icon links and `theme-color`. It uses the same tags as the `head.html` in assets.md, from the site's id in its family row (the hmziq preset, `@hmziq/brand-core/presets/hmziq`, holds hmziq's own rows). Since the integration work, the Astro SiteHead reads the site config (`defineSite`) instead of a roster id, builds every tag with core's `headTags()` on one origin, adds JSON-LD and runs the theme runtime.

The lab's SaaS-only blocks AppWindow and Person were ported too, with the rest of the lab content (see [lab-to-svelte-migration-plan.md](./lab-to-svelte-migration-plan.md)).

## Porting rules (both kits)

(The React lab these rules ported from is gone; rules 4, 5 and 7 still govern kit code, and the Svelte kit is the reference the Astro kit is matched against.)

1. **Same as the Svelte kit.** Component names, prop names, `data-slot` names, classes, copy and motion match the Svelte kit, whose Storybook is the reference. Motion includes the ring motion, the scene's pause button, reduced motion, and three.js loading only when a scene is on the page. Where the two differ, the Svelte kit is right.
2. Framework-free logic (tones, rings, logo recipe, scroll spy, code theme) is imported from `@hmziq/brand-core`, never copied.
3. **Kit files import each other through one kit name**, never through long relative paths. The Svelte kit uses the `$brand` alias (a SvelteKit `kit.alias`). The Astro kit uses the package import `#brand/<path>` with the file's extension, mapped by the kit's own `package.json` `imports` (`"#brand/*": "./src/*"`); a site maps `#brand/*` to `@hmziq/brand-astro/*` (package mode) or to the folder the kit is copied into (copy mode). See [integration.md](./integration.md).
4. Colors come only from core's `theme.css`. Delete the default color variables each library's CLI writes.
5. **`theme.css` relies on markup.** Two rules depend on it:
   - Outline buttons stay unfilled through `[data-slot="button"][data-variant="outline"]`.
   - Icons get the brand stroke through the `.lucide` class.

   Every kit's buttons must carry those two attributes, and every icon must have the `lucide` class. Add them where the library or the Lucide package doesn't.
6. **Brand changes to stock components apply to both kits.** The brand's changes to stock components (listed in each kit's README) apply to both kits. Hover and press movement is always removed.
7. Blocks never read the URL or navigate by themselves. The page passes in the current path and handles navigation.
8. **App UI is Svelte-only.** The Astro kit is for content and marketing sites: no app, dashboard, settings, table or auth blocks in `packages/brand-astro/src/blocks/app/`, and no `/app` pages in `astro-app`. Roster pieces whose `svelteFile` is under `blocks/app/` have no Astro twin and carry a `decision`; stock ui in the app group keeps its Starwind twin. `bun run check:parity` fails if any of this comes back. Decided by the owner on 2026-12-05.

### brand-svelte

```text
packages/brand-svelte/
├── .storybook/
├── src/lib/
│   ├── ui/                      shadcn-svelte stock, with the brand's changes
│   ├── components/              brand pieces
│   ├── blocks/site/             site blocks and content pieces
│   ├── blocks/content/          content-page blocks (content-blocks.md)
│   ├── blocks/app/              app blocks (app-blocks.md)
│   ├── styles/kit.css           the stylesheet the shadcn-svelte CLI edits; never theme.css
│   └── utils.ts
├── components.json · registry.json · README.md
└── vite.config.ts · package.json
```

- Svelte 5 only: runes, snippets, callback props. React's `className` becomes `class`, `children` becomes a snippet, and `render` props become snippets or an `href`.
- No `$app/*` imports. The page owns routing, and the components stay easy to preview in Storybook.
- The `components.json` aliases use `$brand/…`. In a copied project, `$brand` points at `src/lib/brand`.
- The Storybook's manager theme, fonts and preview styles (`brand-theme.ts`, `manager-head.html`, `preview-head.html`) match the old lab's, so the kit's Storybook looks the same.

### brand-astro

```text
packages/brand-astro/
├── src/
│   ├── starwind/                Starwind stock components, with the brand's changes
│   ├── components/              brand pieces
│   ├── blocks/site/             site blocks, content pieces, SiteLayout, SiteHead
│   ├── blocks/content/          content-page blocks (content-blocks.md)
│   └── styles/kit.css           Starwind's stylesheet and the BRAND.md 3.1 adapter; never theme.css
├── starwind.config.json · README.md
└── package.json
```

- Props come through `Astro.props`, and content through default and named slots.
- Interaction works the way Starwind's own components do. Scripts find elements by `data-slot` and wire them once per page through `mountEach` / `onPage` from `@hmziq/brand-core/page`, which also clean up before a ClientRouter swap. Never `run()` plus an `astro:page-load` listener. No React, Svelte or Vue islands.
- A piece with no interaction ships no JS.
- Test BRAND.md's Starwind adapter (section 3.1) here, and fix it where it's wrong.
- Starwind variants that fill status colors solid (success, warning, info, error) are restyled to the soft recipe from BRAND.md section 4. Only orange is ever a solid fill behind text.
- `starwind.config.json` records which Starwind version each stock component came from. `starwind update` shows the upstream changes, which are then merged by hand with the brand's changes.
- Imports: `#brand/*` resolves through package `imports`, to `packages/brand-astro/src` in this repo and in package-mode sites, and to `src/components/brand` in a copied project. No Vite alias and no `tsconfig` paths. The kit exports `./integration`, `./package.json` and `./*` (a mirror of `src/`); there is no barrel export.

#### The Astro integration (2026-12)

`@hmziq/brand-astro/integration` is how a site uses the Astro kit in package mode: `brand({ site: "./src/site.ts" })` in `astro.config.ts`, a site module written with `defineSite` from `@hmziq/brand-core/site`, and two CSS lines (`@import "tailwindcss"; @import "#brand/styles/index.css";`). It serves the site config to every piece (`#brand/site.ts`), sets the base from it, lists only the kit files the site uses for Tailwind, puts core's Markdown plugins on, serves the icon pack, copies only the shader textures pages name, and runs `@hmziq/brand-check` on the built pages. Pieces take their defaults (nav, footer, socials, author, newsletter, theme, topic colors) from the site config; props win. The guide is [integration.md](./integration.md); the contract and the decisions behind it are [integration/PLAN.md](./integration/PLAN.md). `astro-app` is the reference site (its `src/site.ts`, `astro.config.ts` and `src/layouts/Site.astro`), and `apps/site` uses the same wiring.

## The pieces roster

`packages/brand-roster/pieces.json` lists every piece once. For each one it records:

- its name and group (brand, site, content page, app);
- its Svelte story id;
- its anchor in the Astro `/kit` gallery;
- its registry item name in each kit.

Every plan adds its own pieces to the roster. Two tools read it:

- **`bun run check:parity`** fails when a piece in the roster is missing from either kit, from either kit's stories or gallery, or from either registry. A piece can be marked "not yet" while its plan is in progress. It runs in `bun run check`.
- **`bun run compare <piece|group>`** (`scripts/compare.ts`, with Playwright) screenshots the Svelte story and the Astro gallery entry, in light and dark, at 360px and 1280px. It lays them side by side in `compare/` (git-ignored). `bun run compare --pages <path>` does the same for a demo page in both boilerplates. The report relays every shot in the folder, not just the latest run's — so a page-pair run no longer drops the per-piece rows a full run laid down — and `bun run compare --report` rebuilds it from what is there without shooting anything. Every "matches" check in these plans is done from this report.

## Boilerplates

`boilerplates/svelte-app` (SvelteKit with shadcn-svelte) and `boilerplates/astro-app` (Astro with Starwind UI). Each one:

- is a normal project for its framework, with its own `package.json`;
- has the main stylesheet from BRAND.md section 2 (Tailwind, tw-animate, the Onest and JetBrains Mono Fontsource packages, core's `theme.css`, the kit stylesheet), plus an `@source` for core;
- gets its kit through its kit name (`$brand` in svelte-app, `#brand` in astro-app, which also runs the `brand()` integration with a site module in `src/site.ts`), so kit changes show up right away inside this repo;
- is dark by default with a light toggle that remembers the choice. The `dark` class is set before first paint, so the wrong theme never flashes.
- has `SiteHead` in its layout and a placeholder icon pack (assets.md) until the project gets its own;
- has a landing page built from the site blocks, with example content marked as example;
- has a 404 page with the kit's not-found block;
- has the content pages from content-blocks.md.

`svelte-app` also has the app demo from app-blocks.md. The Astro kit has no app layer, so `astro-app` has no app demo.

`astro-app` also has a `/kit` gallery: one page per group, showing every piece in every state. It stands in for Storybook, which doesn't support Astro components. `astro-app` renders on demand with the `@astrojs/node` adapter, so URL params and server islands work.

**Starting a new project:** `bun run new-project <svelte|astro> <folder>` (`scripts/generator/new-project.ts`), with the folder outside this repo:

1. Checks the kit's sources are there, and stops before writing anything if they aren't. Until core is released they aren't, so use `--local`.
2. Copies the boilerplate and names it from `--name` or the folder: package, README, page titles and a rendered icon pack (`--symbol` sets its two letters).
3. Points `@hmziq/brand-core` at the published version. With `--local` or a `--core` tarball, the tarball is copied into `vendor/`, so the project outlives the temp folder.
4. Runs `bun install`, installs the kit from its registry into the kit folder and points the kit name there (`$brand` for SvelteKit, `#brand/*` in `package.json` `imports` for Astro).

`components.json` always ends up naming the public registry, even after a local install. A failed run removes the folder unless `--keep-failed` is set. No import in the boilerplate changes.

| Flag | What it does |
| --- | --- |
| `--local` | Installs from this checkout: core packed, the registries built and served locally |
| `--static` | Plain files, no server. Astro drops the Node adapter, SvelteKit moves to `adapter-static`, and the demo app, live pages and Astro's `/kit` gallery go |

**Fresh-copy check:** `bun run check:fresh-copy <svelte|astro> [--static]` runs `new-project` into a temp folder outside the repo, then builds and type-checks it. A boilerplate, kit or core release happens only when this passes.

## Distribution

| What | How |
| --- | --- |
| `@hmziq/brand-core` | npm package. Semver; Changesets writes the changelog and bumps the version. |
| Svelte kit | Copied into each project from the Svelte registry, with the shadcn-svelte CLI |
| Astro kit | A workspace package or git submodule with the `brand()` integration (package mode), or copied into each project from the Astro registry (copy mode). [integration.md](./integration.md) |
| `@hmziq/brand-check` | The brand rules as a CLI and API, for sources and built pages. Private; used from the workspace or the submodule |
| Dioxus and anything else | `theme.css` from the core package, or from `/theme.css` on the Pages site; classes copied by hand |

Rules:

- Projects import the theme from the package: `@import "@hmziq/brand-core/theme.css";`. No copied theme files.
- Projects add an `@source` for the core package in the main stylesheet, because `tones.ts` holds class names Tailwind has to see.
- The registries ship the kit's own copies of the stock components, with the brand's changes, not upstream's.
- To update a copied component, run the add command again and review the diff. The project keeps its own edits.
- The kits are never published to npm; only their registries are. Changesets versions core, both kits and brand-check as one fixed group: they always share a version, private packages are tagged too, and a site on the submodule moves to a tag with `bun vendor/brand/scripts/consumer-update.ts`. While the kit is 0.x a minor bump is breaking; every breaking changeset says how to migrate (`.changeset/README.md`).
- A LICENSE is needed at the repo root before anything is published (master plan, "Decisions").
- Releases run by hand: `bunx changeset version`, check the fresh copies, `bunx changeset publish`, then deploy the registries.

Everything is served from the existing GitHub Pages site:

| Path | What |
| --- | --- |
| `/` | The Svelte Storybook |
| `/r/svelte/` | The Svelte registry |
| `/r/astro/` | The Astro registry |
| `/theme.css` | The current theme, for projects that don't use npm |
| `/BRAND.md`, `/APP-BLOCKS.md` | Reference documents for agents |

## Repo setup for the kits

- `.gitignore`: add `.svelte-kit`, `.astro` and `compare/`. `dist` and `storybook-static` already match in any folder.
- `trustedDependencies` in the root `package.json`: approve the build scripts the new dependencies need (for example `sharp` for Astro images) next to the existing esbuild approval.
- Lint: run oxlint on the kits' `.ts` files and, where it supports them, on `.svelte` and `.astro` script blocks. `svelte-check` and `astro check` cover types.
- CI runs `bun run check` (including `check:parity`) and every build. `check:fresh-copy` runs before each release.

## Steps

### Step 1: brand-svelte and svelte-app (work item 2)

1. Create `packages/brand-svelte` with `sv create` (library template), Tailwind 4, and `@source` for core.
2. Run `shadcn-svelte init` with the CSS file set to `src/lib/styles/kit.css` and the aliases set to `$brand/…`. Delete the color variables it writes.
3. Add Storybook (`@storybook/sveltekit`) with the a11y and themes addons, dark first, reusing the lab's manager theme and heads. Stories are `*.stories.svelte` files next to each component.
4. Extend `check-colors` and `check-motion` to `.svelte` files (markup and `<style>`), scanning `packages/brand-svelte/src/lib` and `boilerplates/svelte-app`. Stock `ui/` is exempt from the color check but not the motion check. Add one passing and one failing example file for each check.
5. Write `packages/brand-roster/pieces.json`, `check:parity` and `scripts/compare.ts`.
6. List the lab's changes to stock components (porting rule 6).
7. Add shadcn-svelte components as the ported pieces need them, with the brand's changes.
8. Port every brand piece from `apps/lab/src/components/brand`, each with stories for the same states as its React stories.
9. Port the site blocks and content pieces from `apps/lab/src/sites/shared`, and build `SiteHead`.
10. Create `boilerplates/svelte-app` with its landing page and 404 page.
11. Root scripts: `bun run check` also runs `svelte-check` for the kit and the boilerplate; `bun run build` also builds `svelte-app`; `bun run build-storybook` builds both Storybooks.
12. Deploy both Storybooks at the paths above.

**Done when:**

- The pieces in the table above match across kits: `bun run compare` shoots each one's Svelte story and Astro gallery entry in light and dark at 360px and 1280px.
- Buttons carry `data-slot`/`data-variant`, and icons render at the brand stroke.
- axe shows zero violations.
- The checks pass (including `check:parity` for this step's pieces), and each failing example file fails.
- `svelte-app`'s landing page builds and matches the layout of the lab's landing pages, with no theme flash on load.
- `rg '\$app/' packages/brand-svelte/src` finds nothing.

**Step 1 status (updated 2026-10-01).** Done, except the deploy (1.12):

- `packages/brand-svelte` is `sv create` (library) + Tailwind 4 + `shadcn-svelte init`
  (Vega preset, base neutral), with the CSS file at `src/lib/styles/kit.css` and every
  alias on `$brand/…` (a SvelteKit `kit.alias`, handed to Vite and TypeScript both).
  The SvelteKit options — adapter, `$brand`, runes mode — live in the
  `sveltekit()` call in `vite.config.ts` (SvelteKit 3 no longer reads
  `svelte.config.js`); the rest of that file is the Vite half (Tailwind plugin,
  SSR externals). The color variables init wrote are deleted;
  `kit.css` loads the framework CSS and
  nothing else. The stock set the pieces build on is in `ui/` (button, card, alert,
  table, tooltip, input-group) with the lab's two changes applied — the list is in the
  kit's README, with what was compared against what.
- **Import order matters**: the framework CSS must load before core's `theme.css`, or
  Tailwind's `@theme inline` utilities don't resolve the tokens (borders came out as
  `currentColor`). Both app stylesheets — the kit's `src/app.css` and the boilerplate's —
  load `kit.css` first, then the fonts, then the theme.
- Every brand piece, site block and content piece from the table is ported, each with a
  `*.stories.svelte` next to it (96 stories). `SiteHead` is new: the tags a site's
  `head.html` will hold, for a site's id in its site config's family row, with the theme-color hexes
  derived from core's `theme.css` at build time (`readTheme` + `toHex`) rather than
  typed in.
- `bun run compare` (new, `scripts/compare.ts`, Playwright) lays each piece next to its
  lab story in light and dark at 360px and 1280px. All 13 brand pieces with lab stories
  are byte-identical screenshots; `Scene` can't be (it animates — the lab differs from
  itself too) and matches in its `still` story, same canvas size, same pause button.
  Two real bugs it caught are fixed: a button rendered inside a button (the tooltip
  trigger now renders through bits-ui's `child` snippet) and a whitespace text node
  inside `<pre>` adding a line.
- `packages/brand-roster/pieces.json` (every piece in it), `check:parity` and the failing/passing example
  files for `check:colors` and `check:motion` on `.svelte` are in. Astro fields are
  "not yet" until step 2's gallery exists.
- axe: 96 stories, 0 violations (`bun run check:a11y` in the kit, with Storybook running).
  The two page-scope rules are off in the preview config — a story is a component in an
  iframe, and the lab's stories report exactly those two and nothing else. Re-run
  2026-10-02 after the round-2 fixes and the config split below: 313 stories (the
  content and app plans grew the set), still 0 violations.
- `boilerplates/svelte-app` builds: landing page from the site blocks with example copy,
  the lab's not-found design as `+error.svelte`, dark before first paint with a
  remembered light toggle, a placeholder icon pack, and `SiteHead` in the layout.

Still open in this step: nothing. 1.12 is wired: `.github/workflows/storybook.yml`
builds both Storybooks, assembles them into one Pages artifact (the kit's at `/`,
the lab's copied under `lab/`) and deploys it. Both builds emit relative asset URLs,
so neither needs a base path. The layout was checked locally by serving that same
assembled folder: `/` and `/lab/` each load on their own, the `refs.lab` entry shows
in the root sidebar, and a composed story (`?path=/story/lab_<id>`) renders in a
`/lab/iframe.html` ref iframe. The workflow also now runs `bun run check` and
`bun run build` instead of the five single checks, which is what "Repo setup for the
kits" asks CI to run.

### Step 2: brand-astro and astro-app (work item 3)

Needs only structure.md, so it can run alongside step 1.

1. **Test first**, in a scratch Astro app:
   - Starwind's init, with the theme from core and the BRAND.md 3.1 adapter;
   - how Starwind's CLI installs components, how they import each other, and how their interaction runs;
   - whether Starwind's buttons carry `data-slot`/`data-variant`, and whether `@lucide/astro` icons get the `lucide` class;
   - whether the kit alias works for `.astro` files and their scripts (then a `$brand` Vite alias; since the integration work, `#brand/*` package imports);
   - how our own `.astro` files can be installed from a registry. Try Starwind's CLI with a custom registry, then the shadcn CLI with plain file items, then a small copy script, and use the first that works.
2. Create `packages/brand-astro` with Starwind, `kit.css` and the adapter. Delete Starwind's default colors.
3. Extend `check-colors` and `check-motion` to `.astro` files (markup, `<style>` and `<script>`), scanning `packages/brand-astro/src` and `boilerplates/astro-app`. Stock `starwind/` is exempt from the color check but not the motion check. Add one passing and one failing example file for each check.
4. Apply the lab's stock changes (porting rule 6) and restyle Starwind's solid status variants to soft fills.
5. Port every brand piece, then the site blocks and content pieces, and build `SiteLayout` and `SiteHead`.
6. Create `boilerplates/astro-app` with its landing page, 404 page and the `/kit` gallery.
7. Root scripts: `bun run check` also runs `astro check`; `bun run build` also builds `astro-app`.
8. Update BRAND.md section 2's Astro line to say Starwind UI, with no React islands, and section 3.1 with whatever the adapter test fixed.

**Done when:**

- The pieces in the table above match across kits: `bun run compare` shoots each one's Svelte story and Astro gallery entry in light and dark at 360px and 1280px.
- axe (the browser extension or `@axe-core/cli`) shows zero violations on each `/kit` page.
- The checks pass (including `check:parity`), and each failing example file fails.
- `astro-app`'s landing page ships no JS apart from interactive pieces, with no theme flash on load.
- No Starwind component fills a status color solid behind text. The Progress and Slider indicators keep their solid fills — nothing is printed on them; the kit's README records that exception.

**Step 2 status (updated 2026-10-02).** The foundation is built; the pieces
are ported (2.5 below) and the boilerplate exists (content-blocks.md step 3).
The Astro kit has no app layer; the `/kit/app` page and the app blocks named
below were removed on 2026-12-05, so the notes about them are history. Done:

- Step 2.1's tests, in a scratch Astro 7 app. Starwind 3.3 / registry 2.2 /
  runtime 1.2.1. Findings, kept in `packages/brand-astro/README.md`:
  - Buttons carry `data-slot` but not `data-variant`; the kit's Button adds
    it. `@lucide/astro` icons render the `lucide` class, so the brand stroke
    applies. The kit alias (then `$brand`, now `#brand/*`) works for `.astro` files and their `<script>`s.
  - Installing the kit's own files: Starwind's CLI rejects shadcn-shaped
    registry items (its manifest schema is its own and undocumented); the
    shadcn CLI with plain `registry:file` items installs `.astro` files to
    exact paths. **That is the method for step 3's Astro registry.**
- `packages/brand-astro` exists: `kit.css` (Starwind's stylesheet minus its
  colors, plus the 3.1 adapter), the stock set the pieces and blocks build on
  (alert, avatar, badge, button, card, field, input, input-group, kbd, label,
  progress, separator, slider, switch, table, tabs, textarea, tooltip) with
  the brand's changes, `starwind.config.json` recording versions, and
  `astro check` wired into root `bun run typecheck`.
- The 3.1 adapter was tested in a real build. It is correct as written. Two
  of Starwind's own lines must be deleted from `kit.css` alongside its
  colors, or they override core: the `@custom-variant dark` line (core's
  keeps `.light` bands working) and the `--radius-*` scale above `xs`. Both
  are done, and section 3.1 says so (step 2.8 applied: section 2's Astro
  line and section 3.1's adapter note, 2026-10-02).
- `check-colors` and `check-motion` read `.astro` files and scan
  `packages/brand-astro/src` (stock `starwind/` exempt from colors only) and
  `boilerplates/astro-app/src`, with self-testing examples in
  `scripts/examples/`. A scan folder that doesn't exist yet is warned about,
  not fatal, so the checks pass before the boilerplate exists.

Written before the Astro app layer was removed on 2026-12-05: the `/kit/app` page and the `/app` pages named below are history. The `/kit` axe pass has run and is clear: `bun run --filter @hmziq/brand-astro
check:a11y` (`packages/brand-astro/scripts/axe.ts`, with the gallery server
running) reports 0 violations across the five gallery pages (2026-10-02;
it reported 7 before the fixes; re-run in round 3 from a gallery server
started fresh at the round-3 tree — still 5 pages, 0 violations). What
that took:

- The vendored `AlertTitle` renders a `<div>`, not Starwind's `<h5>` — the
  lab's AlertTitle is a plain div (porting rule 1), and the h5 was the
  `heading-order` hit on `/kit/brand` and `/kit/app`.
- The stock `Combobox`'s icon-only trigger names itself
  (`aria-label="Toggle suggestions"`, beside Starwind's own "Clear
  selection"), and the `/kit/app` demo's bare password input carries an
  `aria-label`.
- `/kit/app` wears the `AppShell` it documents instead of nesting a demo
  shell inside the site layout's `<main>` — a shell is a whole page (its
  nav, its main), and nesting one stacked two mains and two "Main" navs on
  one document. The page keeps the top layout (no `/app` page wears it);
  the sidebar one is every `/app` page's.
- Landmarks that share a name on one gallery page got their own, the way
  the content gallery's two PostContents already had: the DetailSection
  demo names itself for screen readers beside the same-titled
  SettingsSection demo, and the second TablePagination demo's nav is
  "Pages, last page" (`navLabel` prop, default "Pages"). DetailSection also
  takes an `aria-labelledby` override now — a literal beside `{...rest}`
  rendered the attribute twice and the browser kept the first.

Everything else this step listed as open has landed: `astro-app` with its `/kit` gallery
(2.6), the root build script (2.7), the BRAND.md edits (2.8), `check:parity`
(it also verifies every roster piece's Astro kit file, and that every
gallery anchor belongs to the roster), `bun run compare` and `.astro` in
`.gitignore`. `bun run compare` ran over the whole roster on 2026-10-02: the
report in `compare/` (git-ignored) carries every piece's lab, Svelte and
Astro shots in both themes at 360px and 1280px — the Astro half for the
first time — and the Astro views match their references (checked across the
lab-story brand pieces and site, content and app samples; the kit's own
`Scene` was separately verified to mount on sites without view transitions,
which the `astro:page-load`-only init had left blank). That first run built
each Astro URL from the piece's roster group, so the ten content pieces
that live in the site gallery (Prose … Kicker) were shot on `/kit/content`,
a page that never carries their anchors; compare now reads each anchor's
gallery page from the gallery pages themselves, the way `check:parity`
does, and those ten were re-shot on `/kit/site` and re-checked. Before
2026-12-05, since `/kit/app` put on the shell, the app group's Astro views were re-shot
(the page's chrome changed, not the pieces), and the report now relays
every shot in the folder — a later `--pages` run had been laying its 21
page pairs over the per-piece rows, which no longer happens.

The whole report was re-captured on 2026-10-02 evening, after the round-2
fix round — it had last been generated at 12:57, before those commits, so
nothing they touched was verified against the fixed code. Both runs went
from servers started after the fixes: the 23 boilerplate page pairs first
(`/blog` and `/blog/example-every-element` added, the pages the blog-layout
fix touched), then the whole roster — 136 pieces, 1236 shots, no
unreachable view — with the app group's Astro half taken again once
`/kit/app` wore the shell. Reading the fresh report back: the pieces round
2 touched were checked across their rows — FilterChip, UsageMeter,
SortMenu, RowActions, AppShell, AppPageHeader, AppTableFrame, ErrorState,
BlogLayout, Wordmark, Scene — the Astro gallery views matching their Svelte
references, with the SortMenu and RowActions triggers also measured equal
where they render (32×32 buttons, 16px icons, the 1.75px brand stroke).

Round 3 then found the evening capture still owed two debts, and paid
both. First, the content-page demo pairs (about, docs, faq, 404, terms, …)
had been left from the morning run on the theory that the fix commits
never touched them — false: the round-2 commits rewrote svelte-app's
`app.css` and `theme.svelte.ts` (every svelte-app page renders them) and
core's markdown callout, whose tone classes the docs pages print. Second,
InlineCode's roster entry pointed its lab half at `custom-code-block--rust`
— CodeBlock's story — so that row could never match; it now points at
`custom-code-block--inline`. The whole report was then re-shot once more,
from five servers started after every fix commit: the 12 content pairs,
the landing pair, the `/blog` pairs (the re-keyed demo pages; the `/app` pairs were
removed 2026-12-05), and the ten roster pieces the shell/states/tables/logo-story
commit touched (Wordmark, Scene, FilterChip, and the app pieces, which are
Svelte-only now: AppShell, AppPageHeader, SettingRow, ErrorState, AppTableFrame,
AuthLayout, UsageMeter). No shot in
`compare/` predates the 14:06 commits any more (1516 shots, 171 subjects),
and the byte-identity read is now **thirteen** lab↔Svelte pairs — every
brand piece with a lab story but `Scene`, which animates (Wordmark's
byte-identity survived its round-2 story changes; InlineCode joined the
set with its roster fix). The docs pages' callouts were verified to carry
their real tone borders in both boilerplates' fresh shots, and the Astro
gallery's FilterChip section was compared element-for-element against its
Svelte reference.

**Step 2.5 status (updated 2026-10-01).** The pieces are ported. Every brand
piece from the kits.md table is in `packages/brand-astro/src/components/`,
the site blocks and content pieces in `src/blocks/site/`, with
`SiteLayout` (the lab's SiteShell, rendering the whole document) and
`SiteHead`; `src/index.ts` is the barrel. `astro check` (0 errors),
`check:colors` and `check-motion` pass, and a throwaway page rendering every
piece once was built with `astro build` to prove they all render — then
deleted. Findings, kept in the kit's README:

- ReactNode props became named slots; `style` objects are kebab-cased by
  `styleText`, because a style attribute ignores React's camelCase names.
  The Svelte kit's `styleText` (`packages/brand-svelte/src/lib/utils.ts`)
  has the same camelCase hole and needs the same fix before its looks are
  compared.
- Interaction, the Starwind way: delegated scripts keyed on `data-slot`,
  rerun on `astro:page-load`. `CopyButton` swaps on `data-copied`;
  `CodeBlock` renders every tab's panel at build time and toggles them;
  `Segmented` and `TopicChips` set `aria-pressed` and bubble a
  `segmented-change` / `topic-change` CustomEvent (the stand-in for the
  lab's callback props), which `PricingPlans` answers by showing the
  matching `[data-billing]` price. Everything else ships no JS.
- `Scene` works in a real build: the dynamic import bundles core's scenes
  plus three as separate chunks, loaded only when a scene is on the page.
  Projects using Scene install `three` themselves (core's optional peer).
- Pieces that must match the lab exactly carry the lab's classes on the
  piece (Notice over Starwind's Alert, cards over Starwind's Card). The
  side-by-side `bun run compare` report is still to come (above), so the
  pixel match is unverified.

### Step 3: Publish core and the registries (work item 4)

Needs steps 1 and 2.

1. Settle the npm scope and the LICENSE (master plan, "Decisions"). Set up Changesets and publish `@hmziq/brand-core`.
2. Write `packages/brand-svelte/registry.json` for every piece in the roster so far, each with its npm dependencies (including core) and the other registry items it needs. Build it into the Pages deploy at `/r/svelte/`.
3. Build the Astro registry at `/r/astro/`, using the install method from step 2's test.
4. Install one component into a fresh SvelteKit app and one into a fresh Astro app. Then install all of them.
5. Write `scripts/generator/new-project.ts` and `check:fresh-copy` for both.
6. Serve `/theme.css` from the Pages deploy.
7. Update BRAND.md:
   - section 2: installing from npm and the registries, and `bun run new-project`;
   - section 9, "Where things live": the Svelte and Astro kit folders instead of the React ones;
   - section 14, the migration checklist: which kit and registry to use.

Content blocks are added to both registries as their plan finishes them. App blocks are Svelte-only and go in the Svelte registry alone.

**Done when:**

- A fresh SvelteKit app and a fresh Astro app each get the theme from the published core and every component from their registry, and look like the references.
- `bun run check:fresh-copy svelte` and `bun run check:fresh-copy astro` both pass.
- BRAND.md tells a new site how to install the brand without reading these plans.

**Step 3 status (updated 2026-10-02).** The machinery is built and both
fresh-copy checks pass against a locally served registry — re-run 2026-10-02
after the content and app blocks landed in the registries (the Svelte registry
has every piece, the Astro registry the brand, site and content pieces; each
check installs every item and builds the copy); the
actual npm publish and the first Pages deploy of the registries are the
by-hand release steps below. Done:

- LICENSE at the root (the custom "hmziq Brand Kit License 1.0", not MIT), and `@hmziq/brand-core` is publishable:
  `license`/`repository` fields, its own README and LICENSE, and a tsup build
  to `dist/` that the export map points at. Shipping TypeScript source broke
  the moment a real project imported it: a site's `vite.config.ts` loads
  core's Markdown plugins in plain Node, and Node refuses to strip types
  under `node_modules` (`ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING`).
  `bun run check` and `bun run build` both build core first, so the workspace
  package stays in step; rebuild after editing `src/`.
- Changesets (`@changesets/cli` at the root, `.changeset/config.json`):
  core is versioned and published, the two kits are versioned as private
  packages (`privatePackages.version: true`, no tag) so each keeps a
  changelog, and `.changeset/README.md` is the release runbook:
  `bunx changeset version` → `bun run registry:generate` → both fresh copies →
  `bunx changeset publish` → push (the Pages workflow then deploys the
  registries).
- Both registries, generated from the roster and the kits' source trees by
  `bun run registry:generate` (scripts/registry-lib.ts +
  scripts/generate-registries.ts): one item per roster piece, one per
  vendored stock folder (`ui-*`, `starwind-*`), `utils`, a `kit` item that
  depends on everything, and a catch-all per blocks folder the roster
  doesn't list yet (`content-blocks`, `app-blocks`) — pieces become their
  own items when their plan rosters them and the generator is re-run. Every
  kit file lands in exactly one item; an item's `registryDependencies` are
  the items its files import.
  - Svelte: `packages/brand-svelte/registry.json`, built by the
    shadcn-svelte CLI's `registry build`. The CLI's alias rewriting does the
    porting-rule-3 work: kit files import `$brand/…`, and installing into a
    project whose `components.json` aliases are `$brand/…` rewrites them
    to the project's own `$brand/…` alias. The CLI's injected `devDependencies` for stock
    components (storybook and friends) are stripped in the build; the kit's
    own `dependencies` already carry what the files import.
  - Astro: `packages/brand-astro/registry.json`, the shadcn CLI's plain
    file-item format from step 2's test, with exact
    `src/components/brand/…` targets and `@hmziq/…` registryDependencies
    resolved through the project's `registries` map.
  - The Scene items carry `three` (core's optional peer): the kit barrel
    exports Scene, so every whole-kit install has to build it.
- `bun run registry:build` (scripts/generator/build-registries.ts) writes the Pages
  layout — `r/svelte/`, `r/astro/`, `theme.css` — into `dist/registries/`
  (git-ignored), including the `styles/vega/index.json` the shadcn-svelte
  CLI fetches before every add. The Storybook workflow copies it into the
  Pages artifact, but only once core's version is not 0.0.0: an unreleased
  version would send installs to npm for a package that isn't there.
- `bun run new-project <svelte|astro> <folder>`
  (scripts/generator/new-project.ts): copies the boilerplate, points
  `@hmziq/brand-core` at the published version (`--core` overrides, e.g. a
  `bun pm pack` tarball before a release), writes the `components.json` the
  CLIs need, points the kit name (`$brand` / `#brand/*`) at the installed kit folder, rewrites the
  in-repo-only lines (each stylesheet's `@source` for the kit — the Svelte
  one to the folder the kit installs into, the Astro one away, since the kit
  sits inside `src/` in a copy — and the vite config's relative imports of
  core's Markdown plugins, which the config's own comment asks for),
  installs, and adds the whole kit from the registry. No import in the
  boilerplate changes. `--local` and `--static` are described under
  "Starting a new project".
- `bun run check:fresh-copy <svelte|astro>` (scripts/generator/check-fresh-copy.ts):
  builds the registries, serves them from `scripts/generator/serve-registries.ts`
  (a separate process — the installs run under `spawnSync`), runs
  `new-project` into a temp folder outside the repo, then builds and
  type-checks the copy.
  While core is unreleased it installs the local `bun pm pack` tarball — the
  same bytes publish would upload — and says so. Both pass.
- BRAND.md: section 2 leads with `bun run new-project` and "The registries"
  table, section 9's "Where things live" points at the kits, section 14
  names the registry per framework.

Deferred, not open — the release steps, which run by hand (the master
plan's "Decisions"):

- The release itself: `bunx changeset version` (0.1.0 with the changeset in
  `.changeset/`), `bunx changeset publish` (needs npm login; the @hmziq
  scope has to exist), then push so the Pages workflow ships `/r/svelte/`,
  `/r/astro/` and `/theme.css`. Until it runs, `@hmziq/brand-core` is 0.0.0
  and not on npm and the live Pages site serves none of the distribution
  table's kit-era URLs, so the public paths in BRAND.md section 2 are
  pending it and `check:fresh-copy`'s registry stays local. Everything the
  release would upload is verified against those local bytes: the copies
  install core from the `bun pm pack` tarball and the kits from a served
  `dist/registries` build. Re-run both fresh-copy checks against the public
  npm package and registry URLs once the release is out.
- (Written before the Astro app layer was removed on 2026-12-05: the `/app` pages named here are history.) The "look like the references" half of the done-when is verified on that
  same pre-release path (2026-10-02, round 3). The `--keep` copies both
  fresh-copy checks built — core from the pack tarball, the whole kit from
  the served registry — were previewed beside the built in-repo
  boilerplates, and their `/`, `/about`, `/blog` and `/app/overview` pages
  are byte-identical screenshots in all 32 pairs (both frameworks, light
  and dark, 360px and 1280px, full page, the `compare.ts` method). The
  references are themselves the matched views — step 1 matched svelte-app's
  landing to the lab's, step 2 the whole roster — so the fresh copies look
  like the references. Reading that half against the public registry URLs
  rides with the release above.

## Not in this plan

- The lab's SaaS-only blocks and product-only demos (they stay in the lab)
- Moving existing sites onto the kits (each site's own repo, BRAND.md section 14)
- React, Svelte or Vue islands inside the Astro kit
- A React kit or React registry
