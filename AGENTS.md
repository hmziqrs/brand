# AGENTS.md — hard rules for every agent working in this repo

Read this file first. These rules bind every task here; the skills below bind on top of them.

## Mandatory skills (every agent, every role)

Before doing any work, read and follow this one:

- `/Users/hmziq/.agents/skills/code-comments/SKILL.md` — zero comments by default; only public-API contract docs, SAFETY blocks, or a proven ≤2-line upstream-constraint note.

When driving a browser, also read and follow `/Users/hmziq/.agents/skills/agent-browser/SKILL.md`.

## Products
| Task | Go to | Check |
| --- | --- | --- |
| Design kit tokens or rules | `packages/brand-core` (`theme.css`), `BRAND.md` | `check:contrast`, `check:brand-kit` |
| A shared piece (both kits) | `packages/brand-roster/pieces.json`, `@hmziq/brand-core/props` | `check:parity`, `check:markup` |
| Brand lint rules | `packages/brand-check/src/rules/` | `bun run test`, `bun run lint` (oxlint plus `check:colors`, `check:motion`, `check:labels`, `check:scale`, `check:classes`) |
| Astro integration for sites | `docs/integration.md` | `check:fresh-package` |
| Website, brand.hmziq.rs | `apps/site/README.md` | `typecheck`, `lint` |
| New project and starters | `boilerplates/README.md`, `scripts/generator/new-project.ts` | `check:fresh-copy svelte` and `astro` (release) |
| Generated assets | `docs/assets.md`, `assets/*/source` | `check:assets` |
| Releases | `.changeset/README.md` | `check:changesets`, `check:exports` (CI and release) |
| What else to update when editing X | `docs/README.md`, "Change-impact index" | the gate in that row |
| `explorations/` | only when the owner asks | none |

## Layout exceptions (why: `docs/icm-audit-plan.md`, section 4)

- `AGENTS.md` also holds hard rules, because harnesses load the root file and nested files are not reliably loaded.
- No `CONTEXT.md` files. Each package's and starter's `README.md` is its contract.
- The `packages/`, `apps/`, `boilerplates/` and `scripts/` folder names are fixed by bun workspaces and by paths other repos read.
- `BRAND.md`, `APP-BLOCKS.md`, `docs/kits.md` and `docs/app-blocks.md` stay single files, because `brand-kit.ts` and Storybook read them whole.

## Bun only (hard rule)

- Use `bun` for everything in this repo: install (`bun install`), add a dependency (`bun add`), run a script (`bun run <script>`), run a file (`bun scripts/x.ts`), run a binary (`bunx`), and filter workspaces (`bun run --filter <pkg> <script>`).
- Never use any package manager besides `bun`, and never run `node` here. Map them: `npx` → `bunx`, `node file.ts` → `bun file.ts`.
- The only lockfile is `bun.lock`. Do not create or update any other lockfile.
- Gates run through bun too: `bun run check`, `bun run check:parity`, and so on.

## The React lab is gone

- The React design lab (`apps/lab/`) was deleted after the 100% Svelte port finished; its git history is the only record left. There is no React code to port from or compare against anymore.
- The kits are the reference now. The Svelte kit's Storybook is the piece reference; `bun run compare` diffs Svelte against the Astro kit and the two boilerplates.

## Kit conventions

- Svelte 5 runes; stock ui comes from the shadcn-svelte CLI (Bits UI); lucide class on icons; `motion-reduce` on animations; the kit is never published (registry only).
- The Astro kit is for content and marketing sites. It has no app layer: no dashboard, settings, table or auth blocks, and no `/app` pages in astro-app. App UI is Svelte-only; roster app pieces carry a `decision` saying so. Don't port app blocks (roster pieces whose `svelteFile` is under `blocks/app/`) to Astro; stock ui in the app group (Button, Tabs, Input…) keeps its Starwind twin. `bun run check:parity` fails if the Astro app layer comes back: `packages/brand-astro/src/blocks/app/`, or `/app` pages, app components, app actions or the `/kit/app` page in astro-app (docs/kits.md, porting rule 8).
- `packages/brand-svelte/src/lib/ui/button/button.svelte` must keep both brand changes: `data-variant` present, no `translate-y-px`. The CLI can revert them — re-verify after any CLI add.
- Materials are surfaces, never pictures: behind a real product visual, a full-width band behind frosted glass, or a whole `MaterialCard` with words on glass. Never a material cover, thumbnail or fake screen; a card that needs a picture gets a real one (UI sketch, line drawing, icon) or none.
- Every Svelte story file must belong to a roster entry in `packages/brand-roster/pieces.json` (`scripts/check-parity.ts` fails on any story outside the roster). Read `packages/brand-roster/pieces.schema.json` before editing the roster.
- Astro kit imports: `#brand/<path under packages/brand-astro/src>` with the file's extension (`#brand/utils.ts`, `#brand/blocks/site/container.astro`). Never `$brand` in Astro code, never an extensionless `#brand/` path. Core by package export (`@hmziq/brand-core/<module>`); a new core module gets a new export. `$brand` stays the Svelte kit's alias.
- Sites use the Astro kit through `brand({ site: "./src/site.ts" })` (`@hmziq/brand-astro/integration`), a site module written with `defineSite` (`@hmziq/brand-core/site`), and `@import "tailwindcss"; @import "#brand/styles/index.css";`. Pieces read defaults from `site` (`#brand/site.ts`); props win. Guide: `docs/integration.md`. Contract: `docs/integration/PLAN.md`.
- Layers (PLAN section 1): core renders nothing; primitives never render an h1/h2 or a Container; pieces never render a Container or an h1 or fix their width; sections own exactly one Container and render the h2 through SectionHead (title sections render the h1); templates compose sections with one title section first; SiteLayout is the shell. Nothing goes before a page's h1, and only SectionHead's `kicker` goes over an h2.
- Labels are sentence case from `@hmziq/brand-core/recipes` (`type.label`, `type.kicker`, `type.small`, `type.number`). No mono, uppercase or tracked labels; mono is for code only. `bun run check:labels` and `brand check` enforce it.
- Page lifecycle: element wiring, observers and timers go through `onPage` / `mountEach` from `@hmziq/brand-core/page`. Never `run(); document.addEventListener("astro:page-load", run)`. Top-level delegated `document` listeners need neither.
- Theme: core's runtime only (`@hmziq/brand-core/theme`, rendered by `ThemeInit` inside SiteHead; `ThemeToggle` inside NavBar). No second theme script or toggle in a page or boilerplate.
- Release notes: every change to a kit package gets a `.changeset/*.md` starting with `Breaking:` (minor, with a `Migrate:` block), `Feature:` or `Fix:` (patch). `bun run check:changesets` enforces the format.
- Kit rules: `docs/kits.md`, `docs/integration.md`, `packages/brand-astro/README.md` and `packages/brand-svelte/README.md`. The port behavior contract (shared localStorage keys `brand-lattice-tweaks` / `brand-ring-tweaks` / `brand-logo-tweaks`, paste clamping, merge-only paste semantics, `CSS.supports('color', …)` validation, browser-guarded canvas probes, `URL.createObjectURL` downloads, pause/seed controls) is 1:1 with what the old lab shipped. Keep it that way. Settings saved under the old `hmziq-*` keys are carried over once.

## Verification

- Gates live in the root `package.json`; `bun run check` chains them. Never invent a gate; never pass `--fix`/`--write` to a gate.
- `bun run lint` runs the brand token gates (colors, motion, labels, scale, classes). `.claude/settings.json` runs `scripts/brand-hook.ts` after every Edit/Write on a scanned file and hands its findings back; fix them, don't ignore them. A `brand-check-ignore-next-line <rule>` comment needs a reason the brand allows.
- `bun run compare` needs all four servers up: kit Storybook 6007, astro gallery 4321, svelte-app 5173, astro-app 4322.

## Presentation parity rules (learned from the brand-docs drift)

- **1:1 includes presentation.** Content parity (same words) and presentation parity (same computed styles against the rendered reference) are separate acceptance criteria; both are required, checked in the same round as the change.
- **When rebuilding a surface rendered by a system the kit lacks** (e.g. Storybook addon-docs), extract that system's styling wholesale first — measured from the rendered reference or read from its stylesheets — before writing any markup. Never rebuild a look property-by-property from complaints.
- **Rebuilt surfaces have no twin to diff against** — they are the highest drift risk. Any page whose shell/layout an agent designs (rather than copies) needs measured extraction from the rendered reference or explicit owner sign-off on the design.
- **Vision/audit runs must diff rendered twins kit-vs-kit**, not just confirm "renders without errors." Unstyled-but-loading is a failure.

## Git discipline

- Never commit without explicit user confirmation for the reviewed changes.

- Explicit paths only in `git add`/`git commit`; never `git add -A`; never `--no-verify`; never push. One logical unit per commit, size-budgeted; match `git log` style.
- Working branch: `master` (the repo commits directly to it; `docs-implementation` no longer exists).
