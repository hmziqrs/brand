# hmziq brand: master plan

**Status: implemented. Updated 2026-10-09: with every plan done and both kits at full parity, the React design lab (`apps/lab`) was deleted — mentions of it below are historical.**

One brand kit that installs into every hmziq site and app, built for **SvelteKit and Astro**. This page is the index: what ships, the plans, the order of work and the open decisions. Each plan holds the detail.

## Who uses the brand

| Consumer | Framework |
| --- | --- |
| blog.hmziq.rs | Astro with Starwind UI |
| gpui-query.freeoxide.com | Astro with Starwind UI |
| gpui-starter.freeoxide.com | Astro with Starwind UI |
| claude-multi.hmziq.xyz | Astro with Starwind UI |
| freeoxide.com | SvelteKit with shadcn-svelte |
| oxlabs.dev | SvelteKit with shadcn-svelte |
| hmziq.rs | React today; moves to SvelteKit or Astro |
| hmziq.xyz (labs) | Dioxus: `theme.css` only, classes copied by hand |
| App sites (admin panels) | SvelteKit (app UI is Svelte-only) |
| New projects | Start from `svelte-app` or `astro-app` |

Every consumer lives in its own repo. So the brand has to install from outside this one.

## What ships

| Piece | What it is | How a site gets it |
| --- | --- | --- |
| `@hmziq/brand-core` | Everything not tied to a framework: theme, colors, logo recipe, rings, code theme, Markdown plugins, shared app logic | npm package |
| Svelte kit (`brand-svelte`) | Svelte 5 components on shadcn-svelte: brand pieces, site blocks, content-page blocks, app blocks | Copied in from its registry |
| Astro kit (`brand-astro`) | Astro components on Starwind UI: the same pieces and blocks, plus the `brand()` integration and one site config per site | A workspace package or git submodule with the integration, or copied in from its registry ([integration.md](./integration.md)) |
| `@hmziq/brand-check` | The brand rules (colors, motion, labels, the token scale, classes Tailwind drops, nothing above the h1) as a CLI and API, for sources and built pages | Workspace package or submodule; the Astro integration runs it on every build |
| `svelte-app`, `astro-app` | Starters with the theme, the kit, a landing page and content pages; `svelte-app` also has the app demo | `bun run new-project` |
| `apps/site` | brand.hmziq.rs, the brand's own landing page, built from the Astro kit | Static build in `apps/site/dist` |
| `apps/site-deploy` | Static deploy of brand.hmziq.rs on Cloudflare Workers: the site at `/`, Storybook at `/storybook/`. `bun run deploy:check` is the dry run, `bun run deploy` goes live; run both in this folder | `apps/site-deploy/dist` |
| Generated assets | Logos, icons, social images, later video | Files per site |

Each kit is built on the library its sites already use: shadcn-svelte for SvelteKit, Starwind UI for Astro. Both share `brand-core`; neither depends on the other.

**React is not shipped.** The brand was worked out in a React design lab (`apps/lab`, deleted once both kits matched it piece for piece); the kits were ported from it and the git history keeps it.

## Change-impact index

What else to update when you edit something, and the gate that catches drift. "none" means no gate: run the step by hand.

| Product | If you edit… | Also update / run | Gate that catches drift |
| --- | --- | --- | --- |
| Kit | `packages/brand-core/theme.css` | `bun run brand-kit:sync`; the hmziq.xyz labs copy classes by hand (see "Who uses the brand") | `check:contrast`, `check:brand-kit` |
| Kit | add or rename a shared piece | roster entry, both kit files, the Svelte story, the props type in `@hmziq/brand-core/props`, a fixture in `markup-fixtures.json`, the `/kit` anchor in `boilerplates/astro-app/src/pages/kit`, `bun run registry:generate`, a changeset | `check:parity`, `check:markup` (in `check`); `check:visual` (release). **Not caught:** a missing changeset (`check:changesets` checks format only) |
| Kit | remove or rename any export | `Breaking:` changeset with `Migrate:` | `check:exports` (CI and release) |
| Kit | `packages/brand-svelte/src/lib/ui/button/button.svelte` or any shadcn CLI add | re-check `data-variant` present and no `translate-y-px` (AGENTS.md) | `check:parity` (button invariants) |
| Kit | shader sources or `shader-posters-manifest.json` | `bun scripts/generate-shader-posters.ts` | `check:shader-posters` |
| Kit | `packages/brand-check/src/rules/*` | `bun run test` | `bun run lint` (`check:colors`, `check:motion`, `check:labels`, `check:scale`, `check:classes`) |
| Kit | a tweaker | keep the `brand-*-tweaks` key and the paste semantics (AGENTS.md) | **none** |
| Website | `apps/site/**` | `bun run --filter brand-site build`; `bun run --filter brand-site render:og` when titles change; deploy by hand from `apps/site-deploy` | `typecheck`, `lint`; CI builds it |
| Generator | `boilerplates/*` or `scripts/generator/new-project.ts` | `bun run check:fresh-copy svelte` and `astro`, with and without `--static` | `check:fresh-copy` (release only) |
| Assets | logo recipe, site roster in `presets/hmziq.ts`, icon pack, social source | `bun run render-assets` | `check:assets` (not video or motion) |
| Assets | Remotion sources | `bun run render:video` / `render:motion` | `check:media` (release) |
| Release | any kit package | a `.changeset/*.md` | `check:changesets` (format only) |
| Consumers | a site's kit version | `bun vendor/brand/scripts/consumer-update.ts` in the site repo | none in this repo |

## The plans

| Plan | Covers |
| --- | --- |
| [structure.md](./structure.md) | The repo layout, `brand-core`, and moving the React code into `apps/lab` |
| [kits.md](./kits.md) | The Svelte kit, the Astro kit, the boilerplates, the pieces roster, the registries and publishing |
| [content-blocks.md](./content-blocks.md) | Blog, docs, changelog, FAQ, legal, contact and 404 blocks, and the shared Markdown setup |
| [app-blocks.md](./app-blocks.md) | Blocks for app screens (shell, settings, tables, sign-in, metrics), built in Svelte only (the Astro kit has no app layer) |
| [assets.md](./assets.md) | Generated logos, icons, social images and video |
| [integration.md](./integration.md) | How an Astro site uses the kit: `brand()`, the site module, the two CSS lines, `#brand` imports, SiteLayout, icons, theme, the page lifecycle, `brand check`, updating. Its build plan is [integration/PLAN.md](./integration/PLAN.md) |
| [live-components.md](./live-components.md) | `LiveBentoCard`: image, text and material scenes inside a Bento tile |
| [material-text.md](./material-text.md) | The material text tweaker: its controls, materials and saved settings |
| [lab-to-svelte-migration-plan.md](./lab-to-svelte-migration-plan.md) | Porting the React lab into the Svelte kit. Done 2026-10-09; historical |
| [parity/PLAN.md](./parity/PLAN.md) | One-to-one parity between the two kits: same API, markup contract and look, with a gate on drift. Historical |

Reference documents at the repo root: `BRAND.md` (the brand rules) and `APP-BLOCKS.md` (the app-block contract, written during app-blocks.md). `packages/brand-roster/pieces.json` lists every piece and where it lives in each kit (kits.md).

## Order of work

| # | Work | Plan | Starts after |
| --- | --- | --- | --- |
| 1 | Pull out `brand-core`; move the React code into `apps/lab` | structure.md, steps 0–2 | — |
| 2 | Svelte kit: brand pieces, site blocks, Storybook, `svelte-app` | kits.md, step 1 | 1 |
| 3 | Astro kit: brand pieces, site blocks, `astro-app` with its `/kit` gallery | kits.md, step 2 | 1 (can run alongside 2) |
| 4 | Publish `brand-core` and both registries; release both boilerplates | kits.md, step 3 | 2 and 3 |
| 5 | Content-page blocks and Markdown in both kits | content-blocks.md | 2 and 3 |
| 6 | App blocks in Svelte, the contract, and the demo in `svelte-app` | app-blocks.md, phases 0–9 | 2 |
| 7 | App blocks in Astro, and the same demo in `astro-app`. Dropped 2026-12-05: the Astro kit has no app layer; app UI is Svelte-only. | app-blocks.md, phase 10 | 3 and 6 |
| 8 | Generated assets | assets.md | 1 (any time after) |
| 9 | Decide the lab's future (see "Decisions") | — | 5 and 7 |

Content blocks come before app blocks because most of the sites are content sites. Moving each existing site onto a kit is separate work, done in that site's repo with BRAND.md section 14 once its kit is released.

## Rules for every plan

- The brand rules are in `BRAND.md`. Plans don't repeat them unless a step depends on one.
- A step is finished when its "Done when" list passes. The next step starts after that.
- "Matches" means side by side in the `bun run compare` report, in light and dark, at 360px and 1280px.
- Every new piece goes into `packages/brand-roster/pieces.json`; `check:parity` keeps the two kits and their registries in step.
- Work on a branch per plan (`structure`, `kits`, `content-blocks`, `app-blocks`, `assets`), with one commit per step.
- Before starting, commit or set aside any unrelated work, and merge any open branch. That's the user's call: ask, don't do it yourself.
- Write the way BRAND.md section 11 says: plain words, short sentences.
- Load the skills for the step before starting it (see Skills below). Install them once with the commands there.

## Skills

An agent works on these plans with skills loaded, and five of them are required: they hold the rules for the libraries the kits are built on, and the plans assume them. Install each one globally, once:

```sh
bunx skills add astrolicious/agent-skills@astro -g
bunx skills add starwind-ui/skills@starwind-ui -g
bunx skills add huntabyte/shadcn-svelte@shadcn-svelte -g
bunx skills add alinaqi/maggy@playwright-testing -g
bunx skills add dalestudy/skills@storybook -g
```

| Skill | Needed for |
| --- | --- |
| `astro` | The Astro kit, `astro-app`, content collections and `server:defer` (kits.md step 2, content-blocks.md step 3) |
| `starwind-ui` | Starwind UI: the base library of the Astro kit, its CLI, its components and its registry |
| `shadcn-svelte` | shadcn-svelte: the base library of the Svelte kit, its CLI, `components.json` and the registry (kits.md step 1, app-blocks.md phases 0–9) |
| `playwright-testing` | Playwright, used by `bun run compare` and the fresh-copy checks (kits.md) |
| `storybook` | Both Storybooks: the stories, the manager theme, the a11y and themes addons (every plan gates on them) |

The rest is already covered by installed skills: `svelte-code-writer` and `svelte-core-bestpractices` for the Svelte 5 kit code, `tailwind` for Tailwind 4 and the theme CSS, `three` for the scenes, `remotion-best-practices` for the video plan in assets.md, and `TanStack Table` for the app table recipe in app-blocks.md. Shiki, the remark and rehype plugins, mdsvex and Satori have no skills; their plans spell out the rules to follow instead.

## Decisions

Asset decisions are in [assets.md](./assets.md). All others:

| Decision | Default | Needed before |
| --- | --- | --- |
| Open work before the restructure | Done: the tweaker work is on `master`, and no `tweakers` branch is left | — |
| npm scope for `brand-core` | `@hmziq`, public; confirm the scope is available | Work item 4 |
| License for core and the kits | hmziq Brand Kit License 1.0 ([LICENSE](../LICENSE)) | Work item 4 |
| How releases run | By hand: `changeset version`, the fresh-copy checks, `changeset publish`, deploy | Work item 4 |
| Interaction in the Astro kit | Starwind's own way; no React, Svelte or Vue islands | Work item 3 |
| Forms in `svelte-app` | Plain SvelteKit form actions with `use:enhance` and zod | Work item 6 |
| First sites to move onto the kits | One Astro site and one SvelteKit site, chosen after work item 4 | Migrations |
| Where hmziq.rs moves | SvelteKit or Astro | Migrating that site |
| The lab once both kits cover everything | Decided 2026-10-09: delete React once the kits cover everything | — |
| Deploying sites from this repo | Only `apps/site`, with the kit's Storybook at `/storybook/`, through `apps/site-deploy`. Otherwise only the Storybooks, the registries and the reference documents deploy from here | — |

## Live and historical docs

| Kind | Docs |
| --- | --- |
| Live | [BRAND.md](../BRAND.md), [APP-BLOCKS.md](../APP-BLOCKS.md) (Svelte only), [integration.md](./integration.md), [kits.md](./kits.md) (its Step 1–3 sections are history), [assets.md](./assets.md), [live-components.md](./live-components.md), [material-text.md](./material-text.md), [.changeset/README.md](../.changeset/README.md), package and starter READMEs ([brand-core](../packages/brand-core/README.md), [brand-svelte](../packages/brand-svelte/README.md), [brand-astro](../packages/brand-astro/README.md), [brand-check](../packages/brand-check/README.md), [svelte-app](../boilerplates/svelte-app/README.md), [astro-app](../boilerplates/astro-app/README.md)), [apps/site/README.md](../apps/site/README.md), [boilerplates/README.md](../boilerplates/README.md), [icm-audit-plan.md](./icm-audit-plan.md) |
| Historical (done; don't execute) | [structure.md](./structure.md), [content-blocks.md](./content-blocks.md), [app-blocks.md](./app-blocks.md), [lab-to-svelte-migration-plan.md](./lab-to-svelte-migration-plan.md), [integration/PLAN.md](./integration/PLAN.md), [parity/PLAN.md](./parity/PLAN.md) |
