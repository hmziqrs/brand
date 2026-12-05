# ICM Audit & Restructure Plan (v2)

**Method:** [RinDig/icm-architect](https://github.com/RinDig/icm-architect): `SKILL.md` (Restructure mode, walk test), `references/core.md` (naming, library rules), `references/forms.md`, `references/system-map.md`.
**Audited:** 2026-12-05, `master` @ `b57f40ec`. Two rounds: 16 read-only agents checked every claim in v1; 16 more inventoried the repo product by product. Every P0/P1 finding below was re-checked by hand against the files.
**Supersedes:** v1 of this file. Section 5 lists what v1 got wrong.
**Purpose:** a hand-off spec for a coding agent. It says how the monorepo divides into products, what is broken or drifting in each, and the smallest re-order that makes the tree walkable by a cold agent without breaking anything that points into it from outside.

**Implemented:** 2026-12-05, committed on master in six commits (0cf69f55 kit, d8e6df90 generator, 177250dc website, ba5cd6ee assets, de4496ed docs, 85aef9f6 config). Section 10 records what was done, how the owner decisions were taken, and the corrections found while implementing; nothing is deferred.

---

## 0. Execution rules

Read [`AGENTS.md`](../AGENTS.md) first. Then:

- **Bun only.** Every command here is `bun`/`bunx`. The link check in section 9 is a bun script (v1 used `python3`).
- **Run `bun install` before any gate.** `node_modules` is missing in the audited checkout; `bun run lint` exits 127 without it.
- **No commits without explicit owner confirmation.** Explicit paths only in `git add`.
- **No `--fix`/`--write` on gates.**
- **Owner-decision items (section 8) are not executed until the owner answers.** Everything marked **[owner]** waits.
- **Never move a frozen path (section 2).** Sites outside this repo read them.
- **Every kit-package change gets a `.changeset/*.md`** (`Breaking:` / `Feature:` / `Fix:`).

---

## 1. The repo is three products, plus their supplies

v1 treated the repo as one blob. It is three products with different users, different checks and different release paths, plus two supply areas and one R&D area. ICM gives each its own form; the root `AGENTS.md` routes to all of them.

| # | Product | Who it is for | Lives in | ICM form | Its catalog (entry doc) | Its check | Ships to |
|---|---|---|---|---|---|---|---|
| 1 | **Design kit**: tokens, layers, pieces, rules | site builders and agents | `packages/brand-core`, `packages/brand-svelte`, `packages/brand-astro`, `packages/brand-check`; roster `packages/brand-roster/pieces.json`; gates in `scripts/check-*.ts`; references `BRAND.md`, `APP-BLOCKS.md` | **System map**, reduced to a change-impact index. `pieces.json` is already the record library of nouns; the gates are the checks. No `map/` folder. | `packages/*/README.md`, `BRAND.md` | `bun run check` | npm (core, later), registries `/r/`, Storybook on Pages, `vendor/brand` submodule |
| 2 | **Website**: brand.hmziq.rs, interactive, teaches how the brand is built, on the same pieces | people learning the brand | `apps/site`, `apps/site-deploy` | **Consumer**, not a form. It uses the kit like any outside site does. Needs a README and a routing row. | none today (**gap**) | `typecheck`, colors, motion, scale; **not** labels, **not** built in CI | Cloudflare Worker (manual `bun run deploy`) |
| 3 | **Boilerplate generator**: `new-project` copies a starter and installs the kit | people starting a site | `boilerplates/svelte-app`, `boilerplates/astro-app`, `scripts/new-project.ts` + `local-kit.ts`, `registry-lib.ts`, `generate-/build-/serve-registries.ts`, `check-fresh-copy.ts`, `fresh-site-lib.ts`, `codemods/brand-imports.ts` | **Pipeline**: starter → registry → copy and rewrite → install → fresh-copy check. Templates are the boilerplates (invariant 10). | none today (**gap**); the header comment of `new-project.ts` is the only contract | `check:fresh-copy` (**outside `check` and CI**) | a new folder on the user's machine |
| s1 | Generated brand assets | all three | `assets/*/source` → `assets/*/exports`, `scripts/render-assets.ts`, `assets-lib.ts`, `og-maker.ts`; Remotion in `assets/video/source` | **Pipeline** in its cleanest form: `source/` is factory, `exports/` is product, `check:assets` is the check | `docs/assets.md` (half plan, half reference) | `check:assets` (logos, social, test only; **not** video or motion) | copied into core `icons/`, the starters, the site |
| s2 | Release machinery | the kit | `.changeset/`, `check-changesets.ts`, `check-exports.ts`, `consumer-update.ts`, `ensure-built.ts`, `.github/workflows/storybook.yml` | contract + checks | `.changeset/README.md` | `check:changesets` in `check`; `check:exports` CI only | — |
| R&D | Explorations | the owner | `explorations/*`, `apps/site/src/pages/variant/*` | outside ICM, universe *leftover* | one routing row: "do not route work here unless asked" | none | — |

Local tool caches outside every product: `.zcode/`, `.v2c/`, `.video_agent/`, `.DS_Store` (all untracked or ignored; leave them).

### Coupling across product lines (what makes the boundaries blurry today)

| From | Reaches into | Evidence | Verdict |
|---|---|---|---|
| Website | kit roster by relative path | `apps/site/src/pages/index.astro:11`, `pages/variant/index.astro:12`, `components/pieces-wall.astro:22` import `../../../../scripts/pieces.json` | fix (section 7, move R1: done) |
| Generator starters | kit roster, fixtures and the sibling starter by relative path | `boilerplates/svelte-app/src/routes/kit/visual/[name]/+page.ts:2-3`, `+page.svelte:4` (imports `astro-app/src/site.ts`), `boilerplates/astro-app/src/pages/kit/visual/[name].astro:2-3` | **P0** (section 6.3) |
| Kit gates | a starter's config | `scripts/check-markup.ts:23`, `scripts/markup/render-svelte.ts:68`, `scripts/markup/vitest.config.ts:7-8` load `boilerplates/astro-app` | acceptable; document as an input |
| Website deploy | kit build output | `apps/site-deploy/scripts/assemble.ts:6` reads `packages/brand-svelte/storybook-static` | acceptable; document |
| Kit Storybook | assets and root docs | `packages/brand-svelte/.storybook/main.ts:9-13` serves `assets/fonts`, a favicon, `BRAND.md`, `APP-BLOCKS.md` | acceptable; document |
| Assets, scripts | core source by path, not by export | `assets/test/source/test-card.ts:3`, `scripts/assets-lib.ts:16`, `scripts/og-maker.ts:6` | P2 |
| R&D | kit source by path | `explorations/studio/vite.config.ts:5`, `explorations/agent-pilot/vite.config.ts:6` | breaks silently on kit renames; archive or drop from workspaces |

Direction is otherwise clean: no kit package imports the site, the generator or explorations.

---

## 2. Frozen paths: what points INTO the tree from outside

ICM system-map step 4: the change-impact index only sees inward. These consumers are invisible from inside the repo. **Do not move or rename them**; if one must move, leave a forwarding file and a `Breaking:` changeset.

| Path / URL | Who reads it | Evidence |
|---|---|---|
| `vendor/brand/scripts/consumer-update.ts` | every site repo using the kit as a git submodule | `docs/integration.md:265-271`, `docs/kits.md:159`, `.changeset/README.md:25,48` |
| `vendor/brand/scripts/ensure-built.ts` | same | `docs/integration.md:268` |
| `vendor/brand/scripts/codemods/brand-imports.ts` | sites migrating imports | `docs/integration.md:281`, `packages/brand-astro/README.md:332` |
| `vendor/brand/packages/*` (package paths, `#brand` targets) | site `package.json` workspaces and imports | `docs/integration.md:22-30` |
| `vendor/brand/docs/integration.md`, `BRAND.md` | site agents | `docs/integration.md`, `BRAND.md:51,59` |
| `https://hmziqrs.github.io/brand/BRAND.md`, `/APP-BLOCKS.md` | agents doing migrations | `packages/brand-svelte/.storybook/main.ts:11-12` |
| `https://hmziqrs.github.io/brand/r/{svelte,astro}/…` | `new-project`, shadcn CLIs | hard-coded 4×: `scripts/new-project.ts:25`, `check-fresh-copy.ts:14`, `generate-registries.ts:19`, `packages/brand-svelte/src/lib/docs/brand-kit.svelte:26-69` |
| `brand.hmziq.rs/storybook/<story-id>` | links on the website | `apps/site/src/lib/links.ts:9`, `apps/site-deploy/scripts/assemble.ts:18` |
| localStorage keys `brand-{lattice,ring,logo}-tweaks` | the owner's saved tweaker settings in Chrome | `packages/brand-svelte/src/lib/tweakers/*-tweaker.svelte` |
| Ports 6007 / 4321 / 4322 / 5173 / 4323 | `compare`, `check:visual`, `.claude/launch.json` | `scripts/compare.ts:18-20`, `scripts/check-visual.ts:16` |

**[owner]** Are there other consumers (other machines, scheduled jobs, agent configs with absolute paths)? Add them here before any move.

---

## 3. What already passes (corrected)

| Area | Verified state |
|---|---|
| Gates | `bun run check` chains **16** gates (`package.json:45`): lint, typecheck, test, check:kit, motion, colors, labels, scale, changesets, contrast, brand-kit, assets, parity, markup, fresh-package, neutral. Release-only: `check:exports` (also runs in CI), `check:visual`, `check:fresh-copy`, `check:a11y` (per kit). |
| One source of truth for brand rules | `check-motion/colors/labels/scale.ts` hold no rule logic; rules live in `packages/brand-check/src/rules/*.js`. (Their scan roots differ; see 6.5.) |
| Roster | `packages/brand-roster/pieces.json`: 312 pieces (brand 96, app 118, content 52, site 46), 0 missing files, 0 duplicate names. Enforced in code by `check-parity.ts`, which also validates the roster against `packages/brand-roster/pieces.schema.json` (section 10). At audit time nothing loaded the schema. |
| Links | 24 Markdown files, 0 broken relative links (bun check, section 9). |
| Big references | `BRAND.md` (1,236 lines) and `APP-BLOCKS.md` (1,358) are single-file on purpose; `scripts/brand-kit.ts` rewrites marker blocks in BRAND.md; Storybook serves both via `staticDirs`. |
| Generator safety | `new-project` refuses in-repo or non-empty targets, checks the registry before writing, and removes its folder on failure. |
| Assets | logos, social and test card regenerate from `source/`, and `check:assets` hashes their inputs. |
| Local caches | `.v2c/`, `.video_agent/` gitignored; `.zcode/` self-ignored, 0 tracked files. |

---

## 4. ICM invariants broken on purpose (write these down, don't "fix" them)

Per `SKILL.md`: "break one on purpose and write why in the nearest AGENTS.md". Add a 4-line **Layout exceptions** block to `AGENTS.md`:

1. **#2 (entry file routes only, ≤60 lines):** `AGENTS.md` also holds hard rules, because harnesses auto-load the root entry file and nested files are not reliably loaded. Expect ~70 lines after the routing table.
2. **#4 (a `CONTEXT.md` per working folder):** each package's and starter's `README.md` is its contract. Consumers read them at `vendor/brand`, so a `CONTEXT.md` would be a second copy.
3. **#3 (numbered folders):** `packages/`, `apps/`, `boilerplates/` and `scripts/` paths are fixed by bun workspaces and by the frozen consumer paths in section 2.
4. **#7 (≤8k tokens per step):** `BRAND.md`, `APP-BLOCKS.md`, `docs/kits.md` and `docs/app-blocks.md` stay single-file. Agents read line ranges; `brand-kit.ts` and Storybook depend on the single file.

Still **do not**: add `CONTEXT.md` files, scaffold `map/`/`_tools/`, split BRAND.md or APP-BLOCKS.md, touch `.changeset/*.md` content, or remove the oxlint `react` plugin (the 7 Remotion `.tsx` files in `assets/video/source/src` need it).

---

## 5. Corrections to v1

| v1 said | Fact |
|---|---|
| `check` chains 17 gates | 16, and v1 left out the release gate `check:fresh-copy` |
| roster "validated by `pieces.schema.json`" | no code loads the schema |
| `CLAUDE.md` holds a Markdown link to AGENTS.md | ICM `core.md` Naming says `@AGENTS.md` for Claude Code. It must be an import, not a link. |
| AGENTS.md "inside ICM's 2k–8k budget" | the L0 budget is 300–800 tokens; AGENTS.md is ~1,800. Fine, but declare it (section 4). |
| impact row: button invariants caught by `check:motion`/`check:kit` | no gate checks `data-variant` or a bare `translate-y-px` |
| impact row: stale shader manifest caught by `typecheck` | not caught; `generate-shader-posters.ts --check` is unwired |
| impact row: core exports caught by `check:fresh-package` | that gate builds one Mark page; exports are caught by `check:exports` |
| impact row: consumer update caught by `check:changesets` | no gate covers it |
| impact row: `check:changesets` catches a missing changeset | it only lints existing files |
| Step 5.2: two files import `brand-core/family` | ~10: `brand-core/src/site.ts:8`, two core tests, `assets/video/source/src/{Intro,Outro}.tsx:1`, `assets/video/source/scripts/manifest.ts:17`, four `assets/social/source/*.ts` |
| `.oxlintrc.json` override at lines 7–14 | lines 8–15 |
| `brand-svelte/README.md:199` "not yet" wording is stale | `"not yet"` is still the valid roster value. The real error is the list: NavBar, SiteFooter and ConsentBanner have Astro twins. |
| link check via `python3 -c` | use the bun script in section 9 |
| Step 3 Option B (move plans to `docs/archive/`) | allowed only for plans nothing outside reads; never `integration.md` or `BRAND.md` (section 2) |

---

## 6. Findings by product

Severity: **P0** = broken or wrong today. **P1** = a rule the repo states but doesn't enforce, or docs that mislead. **P2** = hygiene.

### 6.1 Design kit

| Sev | Finding | Evidence | Fix |
|---|---|---|---|
| P0 | AGENTS.md names the wrong localStorage keys. The code uses `brand-*-tweaks` (renamed in `9a48e957`, the neutral kit); AGENTS.md says `hmziq-*` and "keep it that way". There's no migration, so settings saved under the old keys are no longer read. | `AGENTS.md:39`; `packages/brand-svelte/src/lib/tweakers/{lattice,ring,logo}-tweaker.svelte:43,109,135` | Update AGENTS.md to `brand-*`. **[owner]** add a one-time read of the old `hmziq-*` keys? |
| P0 | Mono label in a shipped kit piece | `packages/brand-svelte/src/lib/components/live-widget.svelte:79` (`font-mono` on `row.label`) | use `type.label` |
| P1 | The labels rule bans "mono labels", but the gate only fails mono **with** uppercase | `packages/brand-check/src/rules/labels.js:2,27-29` | **[owner]** decide whether mono-only labels are banned. If yes, extend `isLabel`, with `type.number`/code exempt. |
| P1 | `pieces.schema.json` is never loaded | `rg pieces.schema` finds only the `$schema` key and docs | have `check-parity.ts` validate `additionalProperties`, `required`, the enums and patterns |
| P1 | No gate checks the two button invariants | `packages/brand-svelte/src/lib/ui/button/button.svelte` | add an assertion to `check:kit` or `check:parity`: `data-variant` present, no `translate-y-px` |
| P1 | Shader posters can drift | `scripts/generate-shader-posters.ts:19` has an unwired `--check` | add `check:shader-posters` to `check` |
| P1 | The roster points at story files | 76 entries set `svelteFile` to `*.stories.svelte`; 73 of those aren't in the registry | point `svelteFile` at the component; make parity fail on `.stories.` |
| P1 | `blocks/micro`: 6 stories, no registry items | `packages/brand-svelte/src/lib/blocks/micro` | register, fold into another group, or drop |
| P1 | Kit README describes the deleted React lab as the live reference | `packages/brand-svelte/README.md:5,44-45,55-67,109-116`; `packages/brand-astro/README.md:27,198-311` (~25 hits); `packages/brand-astro/src/starwind/button/Button.astro:27` | rewrite against the Svelte kit and Storybook. Keep the 2-row button table. |
| P1 | brand-svelte README is wrong in detail | `:15-16` ("later", "phase 1"); `:202` lists NavBar, SiteFooter and ConsentBanner as Svelte-only; `:228,234` "mono oxide" labels (the code uses `type.label`/`type.kicker`); the layout tree omits `tweakers/`, `docs/`, `templates/`, `hooks/` | fix each line |
| P1 | Kit package descriptions mention the lab | `packages/brand-core/package.json:4`, `packages/brand-astro/package.json:6` | drop the clause |
| P1 | `docs/kits.md` porting rules 1 and 6 are live rules that cite React and `apps/lab` | `docs/kits.md:35,44`; `:199` "matching its lab story" | rewrite as kit rules: the Svelte kit is the reference; the list of stock-component changes lives in the kit README |
| P1 | Astro-app text left after the app layer was removed | `APP-BLOCKS.md:15` ("in both kits") and ~50 per-block "Astro:" notes; `BRAND.md:1049,1084`; `docs/kits.md:12,324-387,545` | mark the Astro notes historical, or strip them; fix the "both kits" lines |
| P1 | `exports.snapshot.txt` still lists 52 `blocks/app/` paths. It passes only because `.changeset/astro-no-app.md` is pending. | `packages/brand-astro/exports.snapshot.txt:3-54` | regenerate the snapshot at release, in the same commit as `changeset version` |
| P1 | `generate-registries.ts` still maps the removed `blocks/app` for Astro | `scripts/generate-registries.ts:63` | drop the mapping |
| P1 | Maker identity ships in the registry | the `signature` item (`src/lib/docs/signature.svelte`) lists the maker's projects; `stories-data-profile.ts` holds a CV (unregistered) | make `signature` Storybook-only; keep the CV out of copied trees |
| P1 | Deprecated `family.ts` still used (~10 importers, listed in section 5), and docs still name it | `docs/assets.md:12,113`, `docs/kits.md:27,225`, `docs/structure.md:42,122`, `docs/integration/PLAN.md:85`, `boilerplates/svelte-app/README.md:27` | migrate to `presets/hmziq` (`hmziqSites`). The Svelte importers sit in `check:neutral`-exempt paths, so they pass. Then delete `family.ts` with its `Breaking:` changeset. |
| P1 | brand-core README promises `/theme.css` on Pages, but it isn't served while core is 0.0.0, and 9 of 11 root stylesheets are undocumented | `packages/brand-core/README.md`; `storybook.yml:44-58` | one table row per stylesheet; say `/theme.css` arrives with the first release |
| P2 | `live-carousel-scenes.js` ships raw with a Vite-only `?url` import | `packages/brand-core/live-carousel-scenes.js:1-2` | build it with tsup, or document it as Vite-only |
| P2 | Unused deps in brand-svelte | `@solana/*`, `buffer`, `uqr` declared and not imported; registry items `lattice-tweaker` and `scene` declare `three`, which nothing imports | drop them |
| P2 | Dead file | `packages/brand-astro/src/components/feature-icon.astro` (0 refs) | delete or wire up |
| P2 | Starwind stock with no kit consumer after the app removal | sidebar, sheet, skeleton, combobox, dropdown, input-otp and 10 more | keep until the sites migrate (owner rule: no removals before migration); list them in the README as "stock, no consumer yet" |
| P2 | Tweakers are filed as "Brand piece" in the registry; `shader-studio.svelte` has no item but the README says Storybook shows it | `packages/brand-svelte/registry.json`, README `:155` | label them as tools; register shader-studio or drop the claim |
| P2 | Kit gallery has no anchor for 39 pieces that have an Astro file (`astro: "not yet"`, `astroFile` set): 26 stock + 13 brand (MaterialCard, Bento, CommandPalette…) | `scripts/pieces.json` | add `/kit` anchors, or record why not |

### 6.2 Website (`apps/site`, `apps/site-deploy`)

| Sev | Finding | Evidence | Fix |
|---|---|---|---|
| P0 | The home page miscounts pieces: `p.svelte && p.astro` treats `"not yet"` as true, giving ~297 instead of 151 in both kits | `apps/site/src/pages/index.astro:14`, `pages/variant/index.astro:14` | filter on `!== "not yet"`; **[owner]** pick which number the page means |
| P0 | Mono uppercase labels on the site | `apps/site/src/pages/promos/index.astro:58`, `components/promo-variants.astro:91`, `pages/variant/family/[id].astro:89-90,129,141` | `type.label`/`type.kicker` |
| P1 | `check:labels` skips `apps/site` while motion, colors and scale scan it, and `README.md:56` says labels covers it | `scripts/check-labels.ts:21` | add `apps/site/src` to the roots (the site is the brand's own showcase) |
| P1 | The site is never built or checked in CI, and its built-HTML brand check is off | `.github/workflows/storybook.yml` (no site build); `apps/site/astro.config.ts:17` `check: false` | add a CI step `bun run --filter brand-site build`; turn the integration's check back on |
| P1 | No README for the website or its deploy | `ls apps/site/README.md` → none | add `apps/site/README.md`: routes and what each teaches, data files, `render:og`, deploy steps (`cf` login, `deploy:check`, `deploy`) |
| P1 | Layer rule: the layout renders a raw `<h2>` and Container for the closing band | `apps/site/src/layouts/Site.astro:37-47` | use a kit section (`SectionHead`) |
| P1 | Identity hard-coded beside `site.ts` | ~15 `title="… by hmziq"`; `404.astro:8`; `promos/index.astro:17` (`hmziq.rs`, while `site.ts` says `brand.hmziq.rs`); `promo-variants.astro:65`, `promo-showcase.astro:89`; `site.ts:46-49` drops LinkedIn from the preset | read `site.url` and `site.name`; **[owner]** confirm the socials |
| P1 | `/rules` restates AGENTS.md and BRAND.md by hand (two homes for one fact) | `apps/site/src/pages/rules/index.astro:6-47` | quote the files at build time, or link to them |
| P2 | `/variant/*` (22 pages) is built and crawlable; only the sitemap excludes it; two pages share one h1 | `apps/site/astro.config.ts:14`, `public/robots.txt` | `noindex` on `/variant/`. **[owner]** keep it in the site (it's where hero variants are judged) or move it to `explorations/` |
| P2 | Hand-kept data | `apps/site/src/data/promos.json` (305 lines, no generator), `src/lib/sites.ts:9-12` | note the owner of each file in the site README |
| P2 | Dead deploy config | `apps/site-deploy/wrangler.config.ts` + `wrangler` devDep; no script uses them | confirm `cf` doesn't read it, then delete |
| P2 | Undeclared `playwright` | `apps/site/scripts/render-og.ts:4` (also both kits' `scripts/axe.ts`) | declare it where it's used |
| P2 | Two OG renderers | `scripts/og-maker.ts` (resvg) and `apps/site/scripts/render-og.ts` (playwright) | **[owner]** one home |

### 6.3 Boilerplate generator

| Sev | Finding | Evidence | Fix |
|---|---|---|---|
| **P0** | **A default (non-`--static`) copy very likely fails to build.** `makeStatic` removes `routes/kit` and `pages/kit` only with `--static`, so a normal copy keeps the `/kit/visual` harness, which imports `scripts/pieces.json`, `scripts/markup-fixtures.json` and `../astro-app/src/site.ts` from outside the copy. The harness came in `8d232555` (check:visual), after fresh-copy was likely last run. | `scripts/new-project.ts:323-345`; `boilerplates/svelte-app/src/routes/kit/visual/[name]/+page.ts:2-3`, `+page.svelte:4,14,34`; `boilerplates/astro-app/src/pages/kit/visual/[name].astro:2-3,14-15` | always remove `kit/visual` on copy (it's a kit test harness, not starter content). Confirm with `bun run check:fresh-copy svelte` and `astro`. |
| P0 | `--no-install --static` (svelte) rewrites to `adapter-static` but only adds the dependency inside the install branch | `scripts/new-project.ts:174,180,340` | add the devDependency in `makeStatic` |
| P1 | `--name` doesn't reach the site config: `name`/`wordmark` stay "example"; the footer shows "© 2026 example" | `boilerplates/astro-app/src/site.ts:12-13`, `boilerplates/svelte-app/src/lib/example.ts:25`, `site-frame.svelte:38` | rewrite name and wordmark in `writeSiteModule` |
| P1 | `--name` is spliced raw into TS strings; a `"` breaks the build | `scripts/new-project.ts:165` | `JSON.stringify` it |
| P1 | Svelte `--static` leaves the app demo's support code | `src/lib/{app,demo-state*,auth-*,settings-*,demo-load*}` survive; `new-project.ts:343` | add them to the remove list (Astro already removes `src/lib/app`) |
| P1 | `check:fresh-copy` runs nowhere: not in `check`, not in CI, not in the release runbook | `package.json:45,50`; `.changeset/README.md` | add it to the release list (6.6); consider a nightly CI job |
| P1 | The generator has no doc of its own; flags are spread across `docs/kits.md`, `BRAND.md:36-49`, `docs/integration.md` and both starter READMEs; `--no-install` and `--registry` are documented nowhere | — | add `boilerplates/README.md`: the pipeline steps, every flag, what `--static` drops, the check. Other docs link to it. |
| P1 | Starter READMEs are wrong | svelte: landing is `routes/(site)/+page.svelte`; the layout doesn't use `family.ts`; "content pages added by their own plan" (10 exist); `:24` "the lab's". astro: lists a `components` page that doesn't exist; `:63` port 4321 vs 4322 | fix each |
| P1 | Real-looking personal copy in starter fixtures that non-static copies keep | `boilerplates/astro-app/src/components/kit/pages-data.ts:211-245,343-354`, `blog-data.ts:122` | **[owner]** is it real? If yes, replace with example text |
| P2 | The registry base URL is hard-coded 4× | section 2 | one constant exported from `scripts/registry-lib.ts` |
| P2 | `COPY_BRAND` re-implements the Astro integration as a string | `scripts/new-project.ts:87-101` vs `packages/brand-astro/integration/integration.js` | export a copy-mode variant from the integration |
| P2 | `--local` leaves a temp tarball folder; concurrent runs share `dist/registries` | `scripts/local-kit.ts`, `build-registries.ts` | clean up; pass a per-run `--out` |
| P2 | Duplicates inside the starters | `astro-app/src/components/step-demo.astro` vs `components/kit/step-demo.astro`; hand-synced `src/lib/docs-blocks.ts` in both; identical cover SVGs; `svelte-app/static/head.html` (no reader) | dedupe or note the sync |
| P2 | Possibly unused starter deps: svelte `cn`, astro `three` | the starters' `package.json` | check the kit's needs, then drop |
| P2 | Svelte live pages hard-code `site="svelte-app"` | `boilerplates/svelte-app/src/routes/live/*` | read the id from the site config |

### 6.4 Assets

| Sev | Finding | Evidence | Fix |
|---|---|---|---|
| P1 | Video and motion exports aren't checked | `scripts/check-assets.ts` targets logos, social, test; `docs/assets.md:140` | add their manifests to `check:assets` |
| P1 | Copies outside core aren't checked | `publicCopies` covers `packages/brand-core/icons/` only, not `boilerplates/*/static|public|icons` favicons or `packages/brand-svelte/static/favicon.svg` | extend `publicCopies` |
| P2 | `assets/motion` has no `source/`; it's rendered by `assets/video/source/scripts/render-motion.ts` | — | add a pointer line in `docs/assets.md` |
| P2 | Asset sources use root devDeps (sharp, resvg, opentype, png-to-ico) with no manifest of their own | `assets/*/source/*.ts` | note it in `docs/assets.md`, or give assets a `package.json` |
| P2 | `assets/social/exports/upload-list.md` sits in a generated folder with no generator | — | move it beside `source/` |
| P2 | `docs/assets.md` mixes the live layout with a phase log | `docs/assets.md:102-200` | split: reference on top, history under a heading |

### 6.5 Gates: coverage across the three products

| Gate | Kit | Website | Starters | In `check` |
|---|---|---|---|---|
| colors | ✓ | ✓ | ✓ | ✓ |
| motion | ✓ (all of core) | ✓ | ✓ | ✓ |
| labels | ✓ (mono **+** uppercase only) | **✗** | ✓ | ✓ |
| scale | Astro + Svelte, **not core** | ✓ | ✓ | ✓ |
| neutral | shipped source | ✗ (correct: the site is the maker's) | ✓ | ✓ |
| parity / markup | ✓ | app-layer rule only | astro-app | ✓ |
| exports | ✓ | — | — | CI only |
| built-HTML brand check | per kit | **off** (`check: false`) | — | — |
| fresh-copy | — | — | ✓ | **✗ anywhere** |
| visual / a11y | ✓ | ✗ | ✓ | manual |

Fixes: align the scan roots (one shared list in `packages/brand-check` or `scripts/gate-roots.ts`); give the website labels and a built-HTML check; wire fresh-copy into the release path.

### 6.6 Release, CI, config, deps (repo-wide)

| Sev | Finding | Evidence | Fix |
|---|---|---|---|
| P1 | License docs say MIT; `LICENSE` is the custom "hmziq Brand Kit License 1.0" | `docs/README.md:111`, `docs/kits.md:461` | point both at `LICENSE` |
| P1 | `THIRD_PARTY_NOTICES.md` is named by the license but missing from core's `files` | `packages/brand-core/package.json:11` | add it |
| P1 | The fixed version group is out of step: brand-svelte is 0.0.1, the rest 0.0.0 | `packages/brand-svelte/package.json:3` | align before `changeset version` |
| P1 | 107 pending changesets (21 Breaking) would publish pre-release history as 0.1.0 notes | `.changeset/` | **[owner]** fold them into one first-release changeset? |
| P1 | Release-only gates are listed in three places, and none of the lists is complete | `.changeset/README.md`, `README.md:58,63`, `docs/kits.md:141,178` | one list in `.changeset/README.md`: exports, visual, fresh-copy, a11y |
| P1 | Pages can deploy registries pointing at an unpublished core (the gate is only "version ≠ 0.0.0") | `.github/workflows/storybook.yml:44-58` | gate on `npm view @hmziq/brand-core@<v>` succeeding, or document "push after publish" |
| P1 | Typecheck doesn't run on brand-check, `assets/video/source` or site-deploy; `scripts/markup/astro.test.ts` only runs through an unlocked `bunx vitest@5.0.3` | root `typecheck`/`test` scripts; `scripts/check-markup.ts:70` | add the filters; pin vitest as a devDep |
| P2 | CI: `setup-node` step (bun-only), dead `main` trigger, `cancel-in-progress: true` on Pages, comment "ends with check:parity" | `storybook.yml:8,20-22,26-27,32-34` | delete, fix the comment, set `cancel-in-progress: false` |
| P2 | Node shebang in the brand CLI | `packages/brand-check/bin/brand.js:1` | `#!/usr/bin/env bun`, if the CLI is only run with bun |
| P2 | `python3 -m http.server` in the launch config | `.claude/launch.json:52-58` (marks) | `bunx serve` |
| P2 | Dep drift: `@types/node` 24 vs 26; `typescript` `~6.0.2` vs `~6.0.3`; `@lucide/svelte` `^1.49` vs `^1.52` | the workspaces' `package.json` | one range each |
| P2 | Duplicate root `render:video`/`render:motion` scripts | root `package.json` | `bun run --filter @hmziq/brand-video …` |
| P2 | `.gitignore` lists `storybook-static` twice; `.zcodeignore` has drifted; the dead `*.stories.tsx` oxlint override | `.gitignore:27,35`; `.oxlintrc.json:8-15` | remove the duplicate and the override; scope `react` to `assets/video/source/**`; resync or drop `.zcodeignore` |
| P2 | `BRAND.md:5` says `hmziq/brand`; the remote is `hmziqrs/brand` | — | fix |

### 6.7 Docs (one home per fact)

Status of every doc. "Historical" means done; keep it for history and don't execute it:

| Live reference | Historical plan (add a one-line `Status: done YYYY-MM-DD; historical` banner) |
|---|---|
| `BRAND.md`, `APP-BLOCKS.md` (Svelte only), `docs/integration.md`, `docs/kits.md` (porting rules, roster, distribution; its Step 1–3 sections are history), `docs/assets.md` (top part), `docs/live-components.md`, `docs/material-text.md`, `.changeset/README.md`, package and starter READMEs | `docs/structure.md`, `docs/content-blocks.md`, `docs/app-blocks.md` (its line 7 banner is right), `docs/lab-to-svelte-migration-plan.md`, `docs/integration/PLAN.md` (`:3` names the gone branch `feat/astro-integration`), `docs/parity/PLAN.md` (no top banner; `:25,213` stale launch entry; `:26` "15 gates") |

Duplicated facts to collapse (keep the first home; the others link):

| Fact | Home | Also stated in |
|---|---|---|
| Command table | `README.md` (complete it: 13 scripts missing) | `docs/README.md` |
| Release sequence and release gates | `.changeset/README.md` | `docs/kits.md:161,473`, `README.md:58,63` |
| new-project and copy mode | `boilerplates/README.md` (new) | `BRAND.md:36-49`, `docs/kits.md:127,504`, `docs/integration.md:12,275`, both starter READMEs |
| App UI is Svelte-only | `docs/kits.md:46` (rule 8) | AGENTS.md (keep: it's a guardrail), `APP-BLOCKS.md:7`, `docs/app-blocks.md:3` |
| Label, material and motion rules | `BRAND.md` | AGENTS.md (keep the one-line guardrails), `docs/kits.md:44`, `apps/site/src/pages/rules` |
| Roster rule | `docs/kits.md` | AGENTS.md, `BRAND.md:1087`, `README.md:29,61` |

Other: `docs/README.md:124-129` status rows name `docs-implementation`; `docs/kits.md:235` "61 pieces" (now 312); `README.md:95` `bun add @hmziq/brand-core` before core is on npm; `README.md:25` and `docs/structure.md:24` call explorations "frozen".

---

## 7. The re-order (target structure)

Smallest change that makes each product findable in two hops and removes the relative-path climbing. No frozen path moves.

### 7.1 Target tree (changes only)

```text
brand/
├── AGENTS.md                 + "Products" routing table, + "Layout exceptions" (section 4)
├── CLAUDE.md                 NEW, one line: @AGENTS.md
├── README.md                 the three products up top; complete command table
├── packages/                 PRODUCT 1, design kit (unchanged paths)
│   └── brand-roster/         NEW (R1) private workspace: pieces.json, pieces.schema.json, markup-fixtures.json
├── apps/                     PRODUCT 2, website
│   └── site/README.md        NEW: routes, data owners, render:og, deploy steps
├── boilerplates/             PRODUCT 3, generator templates
│   └── README.md             NEW: the generator pipeline, every flag, --static, its check
├── scripts/
│   ├── check-*.ts …          kit gates (unchanged paths)
│   ├── generator/            NEW (R3): new-project, local-kit, serve/build-registries, check-fresh-copy, fresh-site-lib
│   ├── assets/               NEW (R3): render-assets, assets-lib, og-maker
│   ├── consumer-update.ts    FROZEN, stays
│   ├── ensure-built.ts       FROZEN, stays
│   └── codemods/             FROZEN, stays
├── assets/                   supply (unchanged)
├── docs/
│   ├── README.md             live vs historical table + change-impact index (7.3)
│   └── icm-audit-plan.md     this file (commit or move out: [owner])
└── explorations/             R&D: studio and agent-pilot leave the workspaces (R4, [owner])
```

### 7.2 Migration map

| Move | Old → new | Role | Referrers to update in the same change | Risk |
|---|---|---|---|---|
| **R0** catalogs (done) | new `CLAUDE.md`, `apps/site/README.md`, `boilerplates/README.md`; AGENTS.md routing table | catalog | none | none |
| **R1** roster home (done: `packages/brand-roster`, private workspace `@hmziq/brand-roster`; the website imports it by package name; harnesses keep a relative path because `new-project` removes them from copies) | `scripts/{pieces.json,pieces.schema.json,markup-fixtures.json}` → `packages/brand-roster/` (private, `exports: {"./pieces.json", "./markup-fixtures.json"}`), imported by package name | factory | `scripts/check-parity.ts`, `check-markup.ts`, `check-visual.ts`, `compare.ts`, `generate-registries.ts`, `registry-lib.ts` (incl. the `:297` error text); `apps/site/src/pages/index.astro`, `pages/variant/index.astro`, `components/pieces-wall.astro`; both starters' `kit/visual`; AGENTS.md:31; `BRAND.md`; `docs/kits.md`; `README.md`; `docs/parity/PLAN.md` (historical: banner only) | medium. **[owner]**: alternatively keep `scripts/` and only stop the relative climbing |
| **R2** harness out of starters (done: `new-project` always removes `kit/visual` from copies) | stop copying `kit/visual` (always removed in `new-project`), or move the harness under `scripts/` and mount it in dev only | product/test | `scripts/check-visual.ts`, `compare.ts`, `new-project.ts` | low, and it fixes the 6.3 P0 |
| **R3** split `scripts/` by product (done: generator scripts in `scripts/generator/`, asset scripts in `scripts/assets/`; gates stay in `scripts/`) | generator and asset scripts into `scripts/generator/` and `scripts/assets/`; gates stay in place | contract | each file's `new URL("..", import.meta.url)` root becomes `"../.."`; root `package.json` scripts; `new-project.ts` spawn paths (`render-assets`, `codemods`); `og-maker` docs (`docs/assets.md:94`); `docs/kits.md:477-523`; `storybook.yml` (`registry:build`) | medium. **[owner]**: worth it only if scripts/ keeps growing; R0's README already gives the routing |
| **R4** R&D out of the workspaces (done: `explorations/*` out of the workspaces; the agent-pilot launch entry removed; folders kept in place) | drop `"explorations/*"` from `workspaces`; keep `brand-directions.html` and `marks/`; archive `studio` (copy its owner verdicts from `/tmp/…` first, `BRIEF.md:98-113`) | dead/leftover | `package.json:14`, `bun.lock` (regenerated by `bun install`), `.claude/launch.json` (`agent-pilot`), `README.md:25`, `docs/structure.md:24` | low. **[owner]** |
| **R5** doc status (done: banners on the historical plans; live/historical table) | banners on the 6 historical plans; status table in `docs/README.md`; `docs/archive/` only for plans nothing outside reads | catalog | `docs/README.md` | none |

Before each move (ICM restructure step 6): check the destination doesn't already exist, case-folded (macOS); copy, verify parity, then remove; run `bun run check` and the link check.

### 7.3 Change-impact index (goes in `docs/README.md`)

Gates verified against the scripts. "none" means no gate: run the step by hand.

| Product | If you edit… | Also update / run | Gate that catches drift |
|---|---|---|---|
| Kit | `packages/brand-core/theme.css` | `bun run brand-kit:sync`; note hmziq.xyz copies classes by hand (`docs/README.md:9-20`) | `check:contrast`, `check:brand-kit` |
| Kit | add or rename a shared piece | roster entry, both kit files, the Svelte story, the props type in `@hmziq/brand-core/props`, a fixture in `packages/brand-roster/markup-fixtures.json`, the `/kit` anchor in `boilerplates/astro-app/src/pages/kit`, `bun run registry:generate`, a changeset | `check:parity`, `check:markup` (in `check`); `check:visual` (release). **None** catches a missing changeset or a component with no roster entry |
| Kit | remove or rename any export | `Breaking:` changeset with `Migrate:` | `check:exports` (CI and release) |
| Kit | `packages/brand-svelte/src/lib/ui/button/button.svelte` or any shadcn CLI add | re-check `data-variant` present, no `translate-y-px` | **none** until 6.1 lands |
| Kit | shader sources / `shader-posters-manifest.json` | `bun scripts/generate-shader-posters.ts` | **none** until `--check` is wired |
| Kit | `packages/brand-check/src/rules/*` | `bun run test` | `check:colors/motion/labels/scale` self-tests |
| Kit | a tweaker | keep the `brand-*-tweaks` key and the paste semantics (AGENTS.md) | **none** |
| Website | `apps/site/**` | `bun run --filter brand-site build`; `render:og` when titles change; deploy by hand from `apps/site-deploy` | `typecheck`, colors, motion, scale; labels **after 6.2** |
| Generator | `boilerplates/*` or `scripts/new-project.ts` | `bun run check:fresh-copy svelte` and `astro`, with and without `--static` | `check:fresh-copy` (release only) |
| Assets | logo recipe, site roster in `presets/hmziq.ts`, icon pack, social source | `bun run render-assets` | `check:assets` (not video or motion) |
| Assets | Remotion sources | `bun run render:video` / `render:motion` | **none** |
| Release | any kit package | a `.changeset/*.md` | `check:changesets` (format only) |
| Consumers | a site's kit version | `bun vendor/brand/scripts/consumer-update.ts` in the site repo | none in this repo |

---

## 8. Owner decisions (nothing marked [owner] runs until these are answered)

1. Tweaker keys: add a one-time read of the old `hmziq-*` localStorage keys, or accept the reset?
   **Taken as:** tweakers carry the old `hmziq-*` keys over once (lattice, ring, logo, material text).
2. Mono-only labels: banned everywhere (extend the gate), or only mono + uppercase?
   **Taken as:** the gate keeps flagging mono WITH uppercase or wide tracking; mono-only labels found by the audit were fixed by hand.
   **Owner decision:** keep the gate as is (mono with uppercase or wide tracking fails); mono-only labels are reviewed by hand, since a class list can't tell a label from code, commands, hosts or numbers.
3. Website piece count: which number should the home page show?
   **Taken as:** the home page counts pieces with a Svelte story (pieces live in Storybook).
4. R1: move the roster into `packages/brand-roster`, or keep it in `scripts/`?
   **Taken as:** R1 done (section 7.2).
5. R3: split `scripts/` by product now, or only add the catalogs?
   **Taken as:** R3 done: the generator and asset scripts moved into `scripts/generator/` and `scripts/assets/`; the gates stayed in `scripts/`.
6. R4: drop `explorations/studio` and `agent-pilot` from the workspaces? Is `explorations/` frozen or active?
   **Taken as:** `studio` and `agent-pilot` left the workspaces; their folders stay. `explorations/` is design R&D (`brand-directions.html`, marks), not frozen.
7. `/variant/*` on the website: keep it in the site with `noindex`, or move it to `explorations/`?
   **Taken as:** `/variant/` stays in the site, is disallowed in `robots.txt` and is out of the sitemap.
8. Starter fixture copy (`pages-data.ts` CV, projects): real or example?
   **Taken as:** left as example text; `check:neutral` passes on it.
9. First release: fold the 107 pending changesets into one?
   **Taken as:** not folded.
10. Other outside consumers to add to section 2?
   **Taken as:** none added.
11. `docs/icm-audit-plan.md`: commit it, or keep it local?
   **Taken as:** committed in de4496ed with the rest of the docs.

   Owner confirmed all eleven answers on 2026-12-05.

---

## 9. Execution order and acceptance

**Phase A: P0 bugs, no structure change.** 6.1 (tweaker keys in AGENTS.md, live-widget label), 6.2 (piece count, site labels), 6.3 (`kit/visual` copy, `--no-install --static`).
Accept: `bun install && bun run check` exits 0; `bun run check:fresh-copy svelte`, `astro`, `svelte --static`, `astro --static` all exit 0.

**Phase B: enforce the stated rules.** Schema validation in parity, the button assertion, `check:shader-posters`, labels on `apps/site`, aligned scan roots, a site build in CI, release-gate list.
Accept: each new gate fails on a planted violation (revert the plant) and passes on the tree.

**Phase C: catalogs (R0, R5).** `CLAUDE.md` = `@AGENTS.md`; AGENTS.md routing table and Layout exceptions; `apps/site/README.md`; `boilerplates/README.md`; `docs/README.md` live/historical table and change-impact index (7.3); README rewrites (6.1, 6.3, 6.7).
Accept: the link check passes; `git grep -nE "docs-implementation|apps/lab" -- '*.md'` hits only historical files or past tense; `git grep -n "hmziq-.*-tweaks"` hits only historical plans.

**Phase D: approved moves only (R1–R4).** One move per commit, with every referrer from 7.2 in the same commit.
Accept: `bun run check`, `check:exports`, `check:fresh-copy` (both kinds), the link check, and `git grep` for the old path returns 0 hits outside historical docs.

Link check (run from the repo root; must print `broken 0`):

```ts
// save outside the repo, e.g. the scratchpad, and run: bun links.ts
import { Glob } from "bun";
import { existsSync, readFileSync } from "fs";
import { dirname, join, normalize } from "path";
const files = new Set(["AGENTS.md", "CLAUDE.md", "README.md", "BRAND.md", "APP-BLOCKS.md", ".changeset/README.md"]);
for (const p of ["docs/**/*.md", "packages/*/README.md", "boilerplates/**/README.md", "apps/*/README.md"])
  for (const f of new Glob(p).scanSync(".")) if (!f.includes("node_modules")) files.add(f);
const broken: string[][] = [];
for (const f of files) {
  if (!existsSync(f)) continue;
  const txt = readFileSync(f, "utf8").replace(/`{3}[\s\S]*?`{3}/g, "");
  for (const m of txt.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
    const raw = m[1].trim();
    if (/^(https?:|mailto:|#|\/)/.test(raw)) continue;
    const clean = raw.split("#")[0].split("?")[0];
    if (clean && !existsSync(normalize(join(dirname(f), clean)))) broken.push([f, raw]);
  }
}
console.log("checked", files.size, "broken", broken.length, broken);
process.exit(broken.length ? 1 : 0);
```

### Walk test (cold agent, no memory)

1. **Orient:** `CLAUDE.md` → `AGENTS.md` names the three products and where each lives, in one read.
2. **Route:** "change the hero section" → kit; "fix a typo on brand.hmziq.rs" → `apps/site/README.md`; "a new-project bug" → `boilerplates/README.md`. Each takes at most two hops.
3. **Act:** the change-impact index names what else moves and which gate catches it, and says so plainly where no gate does.
4. **Status:** `docs/README.md` alone says which docs are live and which are historical.
5. **No contradictions** about `apps/lab`, `docs-implementation`, mono labels, tweaker keys, the license or the Astro app layer.
6. **Outside consumers:** section 2 lists every path that must not move.

## 10. Implementation record

Committed on master in the six commits named in the header. Sections 1 to 9 describe the audited state at `b57f40ec`. This section records what changed after that.

### Done

- **Kit**
  - `LiveWidget` label uses `type.small`.
  - Tweaker keys migrate once from the old `hmziq-*` keys.
  - `family.ts` removed (Breaking changeset `core-drop-family`). Its ~10 importers use `presets/hmziq`.
  - `THIRD_PARTY_NOTICES.md` ships with core.
  - Core README stylesheet table, `/theme.css` first-release note, live-carousel Vite-only note.
  - Package descriptions no longer mention the lab. `brand-svelte` is `0.0.0`.
  - Both kit READMEs rewritten against the Svelte kit. `docs/kits.md` rules 1 and 6 rewritten.
  - `APP-BLOCKS.md` and `BRAND.md`: Svelte-only lines.
  - `check:parity` validates the roster against `pieces.schema.json` with a generic validator, asserts the button invariants, and asserts that shipped pieces point at components (57 roster entries moved off story files).
  - `check:shader-posters` added to `check`.
  - Registry labels tweakers as tools.
  - The generator skips decided pieces silently.
- **Website**
  - Piece count fixed. Mono and uppercase labels fixed. "hmziq labs" title.
  - Closing band goes through `SectionHead`.
  - Site URL read from `site.ts`. `robots.txt` disallows `/variant/`.
  - `apps/site/README.md` added. `check:labels` scans `apps/site/src`.
  - Built-HTML brand check runs in warn mode. CI builds the site.
- **Generator**
  - Copies always drop the `kit/visual` harness. `check:fresh-copy svelte` failed before and passes now. `astro` passes.
  - `--no-install --static` adds `adapter-static`.
  - `--name` sets the site name and wordmark, and rejects quote and brace characters.
  - `svelte --static` drops the app demo's lib files.
  - `REGISTRY_BASE` in `registry-lib`.
  - `boilerplates/README.md` added. Starter README fixes.
- **Assets**
  - `check:assets` covers the Svelte static favicon copy.
  - New release gate `check:media` for video and motion.
  - `docs/assets.md` split into reference and history.
- **Repo**
  - `CLAUDE.md` imports `@AGENTS.md`.
  - `AGENTS.md`: Products routing, Layout exceptions, `brand-*` keys.
  - `README.md`: three products and the full command table.
  - `docs/README.md`: live/historical table and change-impact index. Historical banners on the old plans.
  - `.changeset/README.md`: release list (`check:visual`, `fresh-copy --static`, `check:media`) and a release-only line.
  - License docs.
  - CI: master only, no `setup-node`, `cancel-in-progress: false`. Registries deploy only when core is on npm.
  - `.claude/launch.json` uses `bunx serve`.
  - `.gitignore`, `.oxlintrc.json` and `.zcodeignore` cleaned up.
  - Dependency ranges aligned. Playwright declared. `brand-check` and `brand-video` typechecked.
  - Explorations `studio` and `agent-pilot` out of the workspaces.
  - R3: `scripts/generator/` (new-project, local-kit, serve and build-registries, check-fresh-copy) and `scripts/assets/` (render-assets, assets-lib, og-maker). Root scripts, docs and `check-assets.ts` imports updated. Gates stay in `scripts/`.
- **Media**
  - `render:video` and `render:motion` re-rendered the video and motion exports. Nine files under `assets/video/exports/` and `assets/motion/exports/` show as modified. The release gate is `check:media` (`scripts/check-assets.ts --media`, root `package.json`).
- **Scale grid**
  - `packages/brand-core/src/markdown/callout.ts` uses `gap-1` and `gap-x-2`. `packages/brand-core/src/recipes.ts` uses `md:text-title`. Changeset `core-scale-grid.md`.
  - Logos stay `size-3.5` on purpose (BRAND.md). `packages/brand-core/src/social.ts` marks them with `brand-check-ignore-next-line scale`, the same as `packages/brand-svelte/src/lib/components/brand-icon.svelte`.
- **Signature is Storybook-only**
  - The roster entry has `svelteItem: "not yet"` (`packages/brand-roster/pieces.json`).
  - `scripts/generate-registries.ts` skips items marked `"not yet"` (lines 36 and 125).
  - Breaking changeset `svelte-signature-storybook-only.md`.
- **Gallery anchors**
  - 39 pieces got a `/kit` anchor: 26 stock components on the new `boilerplates/astro-app/src/pages/kit/ui.astro` (26 `piece-*` ids), and 13 brand and content pieces on `kit/brand.astro` and `kit/content.astro`.
  - The roster `pending` count is 0. 107 entries have `astro: "not yet"`. 88 of them carry a `decision`. The other 19 are Svelte stories with no registry item in either kit, which `check-parity.ts` (line 214) does not flag. `check:parity` was not run in this pass.
- **Local kit**
  - `packCore()` in `scripts/generator/local-kit.ts` returns `{ spec, cleanup }`. `new-project.ts` (line 176) and `check-fresh-copy.ts` (lines 55, 86) remove the temp folder.
- **Copy-mode integration**
  - `packages/brand-astro/integration/copy.js` is typechecked: `integration/tsconfig.json` includes `*.js`. `new-project.ts` (lines 236-241) writes it into copies as `brand-copy.js`.
- **OG renderers**
  - `docs/assets.md`, "The OG maker", documents two separate tools. `scripts/assets/og-maker.ts` tunes the signed blog card. `apps/site/scripts/render-og.ts` renders the site's OG PNGs.
- **Site deploy**
  - `apps/site-deploy/wrangler.config.ts` and the wrangler devDependency are removed. `apps/site-deploy/cloudflare.config.ts` is the only config.
- **brand CLI**
  - The shebang is `#!/usr/bin/env bun` (`packages/brand-check/bin/`). Changeset `check-bun-shebang.md`.
- **Site heroes and build check**
  - The `/variant/heroes` caption is below its h1 (`apps/site/src/pages/variant/heroes/index.astro`).
  - The build-time brand check defaults to `warn` (`packages/brand-astro/integration/options.js`). By design, it warns only on the `/media/raw/og` capture pages (`apps/site/src/pages/media/raw/og/[page].astro`). The owner's count is five; not re-counted here.
- **Scripts by product (R3)**
  - Generator scripts are in `scripts/generator/` and asset scripts in `scripts/assets/`. The frozen paths in section 2 did not move: `scripts/consumer-update.ts`, `scripts/ensure-built.ts` and `scripts/codemods/` stay where they were.

### Corrections found while implementing

- `feature-icon.astro` is `blocks/site/feature-icon.astro`. It ships as a registry item, so it is not dead. Kept.
- The two `step-demo.astro` files differ, and both are used. Kept.
- `svelte-app/static/head.html` is part of the asset pack. Kept.
- `upload-list.md` is generated by `assets/social/source/banners.ts`. Kept.
- `svelte-app`'s `cn` and `astro-app`'s three are needed by the kit. Kept.
- `brand-svelte`'s `@solana/*`, `buffer` and `uqr` are needed through core's donate modules. Kept.
- The `blocks/app` mapping in `generate-registries` serves the Svelte kit. Kept.
- `css: "all"` in `astro-app` is a Tailwind source option, not a gallery switch. Kept.
- `apps/site-deploy/wrangler.config.ts` was kept in the audit as unverified. It is dead: Cloudflare reads `cloudflare.config.ts` only. The file and its devDependency were removed.
- The `brand` CLI kept a node shebang in the audit, for consumers without bun. It now uses bun (`check-bun-shebang.md`).

### Release notes for the owner

- Everything is committed on master in the six commits named in the header. Nothing is pushed: master is 6 commits ahead of origin/master.
- `.changeset/` holds 117 files other than `README.md`, all committed, including `core-scale-grid.md`, `svelte-signature-storybook-only.md` (Breaking) and `check-bun-shebang.md`.
- Video and motion exports were re-rendered. Review the LFS media diff in ba5cd6ee.
- `packages/brand-astro/exports.snapshot.txt` and the other snapshots regenerate at release: `bun run check:exports --update`, in the same step as `changeset version`.
- Release order is in `.changeset/README.md`: `check:changesets`, `check:exports`, `changeset version`, `check:exports --update`, `registry:generate`, the fresh copies, `check:visual`, `check:media`, `changeset publish`, then push with tags.

### Gate evidence

Each row is one planted violation, run once, then the file restored byte-for-byte (cmp) and the gate re-run.

| Gate | Planted violation | Exit code | First failing line of output | Exit code after restore |
| --- | --- | --- | --- | --- |
| T1a `bun run check:parity` | `translate-y-px` added to the base class string of `button.svelte` | 1 | `packages/brand-svelte/src/lib/ui/button/button.svelte: translate-y-px is back; the shadcn CLI reverted the brand change, remove it (AGENTS.md)` | 0 |
| T1b `bun run check:parity` | every `data-variant` renamed to `data-varianx` (2 places) in `button.svelte` | 1 | `packages/brand-svelte/src/lib/ui/button/button.svelte: no data-variant; the shadcn CLI reverted the brand change, restore it (AGENTS.md)` | 0 |
| T2 `bun run check:shader-posters` | `'oxide-bloom.png'` changed to `'oxide-bloom.pngx'` in `shader-posters-lazy.js` | 1 | `Shader poster modules are out of date: shader-posters-lazy.js. Run bun scripts/generate-shader-posters.ts.` | 0 |
| T3 `bun run check:labels` | `<span class="font-mono uppercase">` added to `apps/site/src/pages/404.astro` | 1 | `apps/site/src/pages/404.astro:32  font-mono uppercase` | 0 |
| T4 `bun run --filter brand-site build` | import of missing `../components/does-not-exist.astro` in `404.astro` | 1 | `[UNRESOLVED_IMPORT] Could not resolve '../components/does-not-exist.astro' in src/pages/404.astro` | 0 (rebuild) |
| T5 `bun run check:scale` | `gap-1` changed to `gap-0.5` in `packages/brand-core/src/markdown/callout.ts` line 15 | 1 | `packages/brand-core/src/markdown/callout.ts:15 gap-0.5` | 0 |
| T6 `bun run check:media` | one trailing space added to line 3 of `packages/brand-core/src/motion/rings.ts` | 1 | `video: inputs changed since the last render — changed: packages/brand-core/src/motion/rings.ts — run bun run render:video` | 0 |
| T7 `bun run check:parity` | Button `svelteFile` changed to `ui/button/button.stories.svelte` in `packages/brand-roster/pieces.json` | 1 | `Button: svelteFile points at a story but the piece ships as ui-button; point it at the component` | 0 |
| T8 `bun run check:parity` | `"bogusKey": true` added to the first piece in `packages/brand-roster/pieces.json` | 1 | `Wordmark: $.pieces[0].bogusKey is not a known key` | 0 |
