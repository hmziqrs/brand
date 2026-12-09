# Plan: Scaling `@hmziqrs/brand` as Modular NPM Packages

> **Goal:** Turn `hmziqrs/brand` into a modular, minimal-config NPM package suite that scales cleanly across **10+ first-party repos** (Astro, Svelte, Expo, Cloudflare Workers, APIs, CLIs) and **3rd-party themed sites** (reusing the design system and components with custom color schemes), using `/Users/hmziq/os/blog` as the first pilot consumer.

---

## 1. Core Architectural Decision: NPM Packages Over Git Submodules

Moving from `vendor/brand` git submodules to versioned NPM packages is the right call for 10+ repos:

| Dimension | Git Submodule (`vendor/brand`) | NPM Packages (`@hmziqrs/*`) |
|---|---|---|
| **Per-repo boilerplate** | `submodules: recursive` in every CI job, 3+ root `workspaces` entries, `brand:ensure` in 6 scripts, `vendor/brand/...` paths | `bun add` + ~5–10 lines of config |
| **Non-UI repos (APIs, CLIs, native)** | Must pull entire 35MB UI kit repo just to get the linter | Install `@hmziqrs/brand-check` only (2 tiny runtime deps) |
| **Versioning & rollouts** | Manual SHA bumps, dirty-submodule drift, no semver | Semver, changelogs, `bun update` |
| **3rd-party consumers** | Awkward git submodule setup + private repo friction | Standard package install (public or private registry) |

### Target Package Topology (4 packages — keep it lean)

Do **not** create a separate `@hmziqrs/brand-config` package unless you later want config decoupled from the checker; hosting presets inside `@hmziqrs/brand-check` keeps every repo to a single devDependency for all quality gates.

1. **`@hmziqrs/brand-check`** *(devDependency in **every** repo — UI and non-UI)*
   - Compiled JS + `.d.ts` (Node 22.12+ and Bun compatible).
   - Uniquely named bin: **`hmziq-brand`** (avoids colliding with the unrelated `brand` package on npm when invoked via `bunx`).
   - Subcommands: `check`, `lint`, `fmt`, `hook`, `contrast`, `init`.
   - Exported presets:
     - `./oxlint` (plain ESM `.js` — base rules, `**/` consumer-safe globs)
     - `./oxlint/type-aware` (plain ESM `.js` — layered rules requiring `oxlint-tsgolint`)
     - `./oxfmt.json` (shared formatter config)
     - `./tsconfig.strict.json` (strictness-only overlay — safe to layer on Astro, SvelteKit, Expo, Workers)
2. **`@hmziqrs/brand-core`** *(runtime dependency in UI repos)*
   - Framework-free design system: CSS tokens (`system.css` + `palette.css`), recipes, color/contrast math, Shiki theme, Markdown plugins, `defineSite` / `SitePreset` types.
   - Prebuilt `dist/` via `prepack` (eliminates consumer `tsup` and `ensure-built.ts`).
   - Shared assets (fonts, social/OG helpers) exported cleanly via `./assets/*` (or a dedicated `@hmziqrs/brand-assets` if font size warrants keeping `brand-core` slim) so consumers never hardcode `vendor/brand/assets/...`.
3. **`@hmziqrs/brand-astro`** *(UI repos on Astro 7)*
   - Astro components (`#brand/*`) + compiled `integration/` (`index.js` + `.d.ts`).
   - `@hmziqrs/brand-check` as an optional `peerDependency` (not a private `optionalDependency`).
   - `brand()` post-build `checkBuiltHtml()` reads the consumer's `brand` config and exemptions instead of ignoring them.
4. **`@hmziqrs/brand-svelte`** *(UI repos on Svelte 5)*
   - Svelte 5 components + registry; fix `files` / CSS exports so packed tarballs resolve cleanly without workspace symlinks.

---

## 2. Phased Implementation Plan in `~/brand`

### Phase 0 — Distribution, Compilation & Release Pipeline
*Status: ready to release `brand-core`, `brand-check`, `brand-astro` and `brand-svelte` 0.1.0 to public npm with `bun run release`; not published yet (npm has no `@hmziqrs/*` packages and there are no release tags).*

- [x] **Decide registry & license tier:**
  - [x] Confirm public npm vs. private registry (GitHub Packages / npm org) for `@hmziqrs/*`. (public npm)
  - [ ] Clarify `LICENSE` ("Brand Kit License 1.0") for 3rd-party commercial / `credit: false` sites (separate license key or private package tier). (the LICENSE text says a paid license removes the credit; no license key or private tier yet)
- [x] **Compile consumer-facing JS entry points:** (the `hmziq-brand` bin has a `#!/usr/bin/env node` shebang and uses no Bun APIs, so it runs on Node 22.12+ and on Bun; `.ts` configs need Node 22.18+ type stripping, and `init` writes `.mjs` below that; the library is compiled for Node-run Astro builds)
  - Build `@hmziqrs/brand-check` to `dist/index.js`, `dist/index.d.ts`, and `dist/bin/hmziq-brand.js` (`#!/usr/bin/env node` or explicit Bun-only contract in `engines` — prefer Node+Bun compatible JS).
  - Build `@hmziqrs/brand-astro/integration` to `dist/integration/index.js` + `.d.ts` so Node-run Astro builds never choke on raw `.ts` inside `node_modules`.
  - Add `"prepack": "bun run build"` to `@hmziqrs/brand-core` (and verify `dist/` is included in `bun pm pack`). (brand-core's prepack runs `ensure-built --force`)
- [x] **Package external assets:** (`@hmziqrs/brand-core/social/*`, `@hmziqrs/brand-core/assets/fonts/*`)
  - Audit consumer references to repo-level `assets/` (`fonts`, `social/source` OG helpers) and export them from `@hmziqrs/brand-core` (or `@hmziqrs/brand-assets`).
- [x] **Restore versioning & release workflow:** (`scripts/release.ts`: publish in order, tag `<name>@<version>`; Changesets was dropped on purpose, `.changeset` is gitignored)
  - Remove `private: true` on publishable packages, adopt semver (`0.1.0`+), ensure publish rewrites `workspace:*` to real semver ranges (`bun publish`).
  - Restore Changesets (or a lightweight tag + release-manifest workflow) — or delete dead `scripts/consumer-update.ts` and `integration/version-notice.ts` until tags/changelogs exist. (tag workflow; both dead files are deleted)
- [x] **Tarball smoke-test in CI:** (`check:fresh-package` and `check:third-party`: tarballs of all four packages, the CLI under Node and Bun, social cards, fonts, Astro and SvelteKit builds)
  - Extend `scripts/check-fresh-package.ts` to run `bun pm pack` on all packages and install the tarballs into clean temp fixtures (Node + Bun, UI + non-UI + 3rd-party theme) with zero workspace symlinks.

---

### Phase 1 — Unified Scope Config & Consumer-Ready `@hmziqrs/brand-check`
*Fixes the 5 consumer blockers discovered in the audit: `.gitignore` blindness, single-cwd config, comment false positives, Astro integration mismatch, and hook fragility.*

- [x] **One dogfooded config schema (`brand.config.ts` / `brand.config.json`, with `package.json` `"brand"` fallback):**
  - [x] Nearest-config discovery walking up from target/edited file to repo root.
  - [x] Named `scopes` so one root command covers an entire monorepo:
    ```ts
    export default {
      since: undefined, // optional baseline commit/branch for comments & suppressions
      theme: undefined, // optional 3rd-party palette.css (auto-exempt from colors + contrast-checked)
      scopes: [
        {
          name: "web",
          paths: ["apps/web/src"],
          html: "apps/web/dist",
          stylesheet: "apps/web/src/styles/global.css",
          profile: "hmziq", // "hmziq" | "core"
          enable: ["comments"],
          exempt: {
            colors: ["apps/web/src/components/og/**"],
            "above-h1": ["apps/web/dist/vespervale/**"],
          },
        },
        {
          name: "repo-gates",
          paths: ["apps/api/src", "apps/native", "packages", "scripts", "site.config.ts"],
          rules: ["comments", "suppressions"],
        },
      ],
    };
    ```
  - [x] Validate unknown config keys with clear errors.
  - [x] **Dogfood it in `brand` itself** and delete `scripts/brand-scopes.ts`.
- [x] **`.gitignore`-aware file discovery:**
  - Switch `packages/brand-check/src/files.ts` from naive directory walking to `git ls-files -co --exclude-standard` (with fallback + built-in default ignores for `dist`, `build`, `coverage`, `.astro`, `.wrangler`, `vendor`, `*.d.ts`).
- [x] **Fix `comments` and `suppressions` edge cases:**
  - [x] Allow `/// <reference ... />` triple-slash directives, `/* why: ... */` block comments (needed for CSS/HTML/Astro), and JSDoc `@type` in `.js` files.
  - [x] Reconcile `@ts-expect-error` policy between `suppressions` and `oxlint` — pick one rule across both. (both allow it with a description)
  - [x] Replace hardcoded `"add the path to scripts/brand-scopes.ts"` in `packages/brand-check/src/rules/suppressions.ts` with a consumer-facing message pointing to `brand.config` / `package.json`.
- [x] **Share config with `@hmziqrs/brand-astro`:**
  - Update `brand-astro`'s `checkBuiltHtml()` to load the consumer's `brand` config (`exempt`, `warn`, `html`) so CLI and Astro build checks never disagree.
- [x] **Expose `hmziq-brand hook`:**
  - Support both `--file <path>` (agent-agnostic) and Claude Code `PostToolUse` stdin JSON.
  - Resolve the owning scope from the edited file's path; fast no-op outside configured scopes.
  - Default `comments`/`suppressions` in hook mode to `since: "HEAD"` so editing a legacy file only blocks *newly added* violations rather than pre-existing debt. (the default applies to every rule in hook mode)

---

### Phase 2 — Shareable Lint, Format & TypeScript Presets
*Important constraint verified on `oxlint 1.95`: `.oxlintrc.json` `"extends"` only accepts relative file paths, not package specifiers, and Node refuses `.ts` files inside `node_modules`.*

- [x] **Export plain ESM `.js` oxlint presets from `@hmziqrs/brand-check`:**
  - `./oxlint` — base rules (no `brand`-internal paths; use `**/` globs so overrides work at any monorepo depth).
  - `./oxlint/type-aware` — opt-in type-aware rules (documents `oxlint-tsgolint` peer dep).
  - Consumers either use `oxlint.config.ts` (`defineConfig({ extends: [brandOxlint] })`) **or** run `hmziq-brand lint` (a thin wrapper that resolves the preset and passes `--deny-warnings --report-unused-disable-directives-severity=error` automatically, and `--type-aware` when `oxlint-tsgolint` is installed).
- [x] **Export shared `oxfmt` preset:**
  - `./oxfmt.json` + `hmziq-brand fmt` / `hmziq-brand fmt --check`.
- [x] **Export strictness-only TypeScript overlay (`./tsconfig.strict.json`):**
  - Include only strictness flags (`strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`).
  - Omit `module`, `target`, `lib`, `jsx`, `noEmit`, `moduleDetection`, and `erasableSyntaxOnly` so Astro (`astro/tsconfigs/strict`), SvelteKit, Expo (`expo/tsconfig.base`), and Cloudflare Workers keep their own environment bases without conflict.
- [ ] **Dogfood in `brand`:**
  - Make `~/brand`'s own root lint/tsconfig extend the exported presets so they can never drift. (lint and tsconfig do; the root has no `.oxfmtrc.json` for the shared oxfmt preset)
- [x] **Add `hmziq-brand init`:**
  - Scaffolds the minimal config files (`brand.config.ts`, `oxlint.config.ts`, `.oxfmtrc.json`, optional `.claude/settings.json` hook) for a new repo in one command.

---

### Phase 3 — 3rd-Party Color Schemes & Neutral Theme Contract
*Audit finding: `theme.css` + kits had ~65–70 direct references to `--orange`, `--on-orange`, `.band-orange`, `--mark-square` (literal `oklch`), and `RingMotion.orange`. Overriding `--primary` alone produces a half-themed site.*

- [x] **Split `packages/brand-core/theme.css` into two layers:**
  1. `system.css` — typography scale, weights, radii, shadows, spacing, dark variant, base/component layers (never overridden by 3rd parties).
  2. `palette.css` — hmziq's default color tokens (light + dark).
  - Keep `theme.css` as a convenience barrel importing `system.css` + `palette.css` for 1st-party hmziq repos.
- [x] **Replace hardcoded accent hues in components with semantic roles:**
  - [x] Introduce `--brand`, `--on-brand`, `--brand-ink`, `--brand-display`, `.band-brand`, and derive `--mark-square` from `--brand` (defaulting `--brand: var(--orange)` in hmziq's `palette.css`).
  - [x] Audit and migrate direct `orange` references across `brand-core`, `brand-astro`, and `brand-svelte` (`--orange` stays strictly a data/chart/status hue). (`HeatField` draws in `text-brand`; `.band-orange`, `--on-orange`, `--band-orange-muted`, `band="orange"` and `RingMotion.orange` stay as aliases, and `orange` stays a tone and logo color)
  - [x] Ensure `--primary-foreground` / `--on-brand` is part of the palette contract so dark 3rd-party primaries maintain AA contrast.
- [x] **Separate universal rules from hmziq-house rules in `@hmziqrs/brand-check`:**
  - [x] `"profile": "hmziq"` — all rules (including `scale`, `scale-names`, `labels`). (`comments` stays opt-in through `enable`)
  - [x] `"profile": "core"` — universal invariants (`colors`, `motion`, `above-h1`, `classes`, `suppressions`) for 3rd-party sites that customize spacing/type scales or use different UI primitives. (`comments` is opt-in in both profiles: `enable: ["comments"]`; see `packages/brand-check/README.md`)
- [x] **Expose `hmziq-brand contrast --theme <palette.css>`:**
  - [x] Compose `system.css` + consumer `palette.css` before running `color.measure()` so inherited tokens resolve accurately, and verify all required semantic tokens are overridden (catching half-migrated palettes).
  - [x] Document the contract for non-CSS color consumers (OG card generators / `SiteHead` `theme-color` reading composed tokens). (`packages/brand-core/README.md` "Custom palette": `SiteHead` `palette`, `themeColors(paletteCss + systemCss)`, and a `readTheme` token map for `@hmziqrs/brand-core/social/*`)
- [x] **Add a 3rd-party fixture in CI:**
  - A neutral-identity, non-orange (e.g. blue/slate) Astro fixture using `defineSite` (without `presets/hmziq`), passing `hmziq-brand check` + `hmziq-brand contrast` in light and dark mode. (`scripts/check-third-party.ts`)

---

### Phase 4 — Pilot Migration in `/Users/hmziq/os/blog`
*Prove the full minimal-config NPM workflow on `blog` before touching the other 10+ repos.*

1. **Resolve dirty submodule first:** Re-port the local LinkedIn SVG icon edits cleanly onto `~/brand` (zero comments, matching `origin/master`'s icon structure) or explicitly drop them.
2. **Swap `vendor/brand` submodule → NPM packages:**
   - Remove `.gitmodules`, `vendor/brand`, `brand:ensure` scripts, `vendor/brand/packages/*` workspace globs, and `vendor/brand/assets` paths (`BRAND_FONTS_DIR`, `$brand-assets`, `sync-brand-assets.ts`).
   - Install `@hmziqrs/brand-check` at root; `@hmziqrs/brand-core` + `@hmziqrs/brand-astro` in `apps/web`.
3. **Clean up `1991e62d → 801ed126` breaking changes in `blog`:**
   - Delete the now-obsolete `font-weight: 400` prose pin in `apps/web/src/styles/global.css`, `prose-weights.test.ts`, and the weight-step rule in `CLAUDE.md` (upstream unified weights to `300/400/500/600` in both modes).
   - Update `CLAUDE.md` and `apps/web/src/pages/[page].astro` to remove deleted `BRAND.md` references (point agents at `@hmziqrs/brand-astro` barrel exports).
   - Fix the **16 `scale` / `scale-names` findings** in `apps/web/src`.
4. **Wire minimal config & CI:**
   - Add `brand.config.ts` (web scope + repo-wide `comments`/`suppressions` scope), `oxlint.config.ts`, and `.oxfmtrc.json`.
   - Update `.github/workflows/ci.yml`: run `hmziq-brand check` **after** `apps/web` `build` (so HTML rules check fresh `dist/`), with `fetch-depth: 0` if ratcheting `comments`/`suppressions` via `--since` (113 tracked comments + 2 `eslint-disable` suppressions).
   - Adopt `oxlint` preset in two steps: clean up the ~148 base findings, then install `oxlint-tsgolint` and enable `type-aware`.
   - Enable `hmziq-brand hook` in `.claude/settings.json`.
5. **Visual verification:** Check light/dark mode headings, radii (`rounded-sm`/`xl`), shadows, and `SiteLayout` spacing on desktop and mobile.

---

### Phase 5 — Rollout Footprint for 10+ Repos & 3rd-Party Sites

Once Phase 0–4 pass on `blog`, every new repo needs only:

- **First-party UI repo:**
  - `bun add @hmziqrs/brand-core @hmziqrs/brand-astro` + `bun add -D @hmziqrs/brand-check oxlint oxlint-tsgolint oxfmt`
  - `bunx hmziq-brand init` → generates 3 tiny config files (`brand.config.ts`, `oxlint.config.ts`, `.oxfmtrc.json`) + optional `.claude/settings.json` hook.
- **First-party non-UI repo (API, Worker, CLI, native):**
  - `bun add -D @hmziqrs/brand-check oxlint oxlint-tsgolint oxfmt`
  - `bunx hmziq-brand init --non-ui` → zero UI packages, gets `oxlint` + `oxfmt` + `comments`/`suppressions` + hook.
- **3rd-party themed UI repo:**
  - Same as UI repo, plus `src/styles/palette.css` overriding the semantic palette tokens (`--brand*`, `--background`, `--foreground`, surfaces) and `theme: "src/styles/palette.css"` in `brand.config.ts` (auto-exempted from `colors` + verified by `hmziq-brand contrast`).
