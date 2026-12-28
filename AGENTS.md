# AGENTS.md

- Bun only: `bun install`, `bun add`, `bun run <script>`, `bun file.ts`, `bunx`. Never npm, npx, yarn, pnpm or node.
- TypeScript 7.1 runs on Rust (`bun check` + `"typescript": "npm:tsrs@7.1.0"` via root `workspaces.catalog` and `overrides`); never install Microsoft's Go `typescript` or `@astrojs/check`. Centralize shared monorepo dependencies in root `workspaces.catalog` (`"catalog:"`, keeping `peerDependencies` explicit).
- After every edit run `bun run lint` (`ensure-built.ts`, `sync-kits.ts`, `bun lint`, `lint-brand.ts`); before you finish run `bun run check` (`scripts/check-all.ts`, 29 parallel gates). `bun run test` runs all 7 test suites in parallel (`scripts/test-all.ts`). Fix what they report; never pass `--fix` or `--write` to a gate.
- `bun lint` (`bunfig.toml`) limits: `complexity <= 15` (`8` strict), `max-depth <= 3`, `max-params <= 5` (`3` strict), `max-lines-per-function <= 100` (`50` strict), no `any`/`!`/`console` in `**/src/**`.
- No other docs: read the code, its types and the check output.
- Before building UI, load `brand-ui` (`skills/brand-ui/SKILL.md`); use `bunx hmziq-brand find` / `show` and direct subpath imports (`#brand/*`, `@hmziqrs/brand-svelte/*`).
- Never use parent-relative (`../`) imports in apps or starters; use alias/subpath imports (`#brand/*`, `#src/*`, `#lib/*`, `#root/*`, `@hmziqrs/*`). Same-folder `./` imports are only allowed when unavoidable (e.g. SvelteKit `./$types` or sibling files).
- Always use real locale URL prefixes (`/ar/...`, `/zh/...`, base locale at `/`) for localization — never `localStorage`, cookies, or `?lang=` query params. Use `createI18nMiddleware`, `[locale]` routes, default `LocaleSwitcher` URLs, and `localizedSitemap`.
- Keep kits lean: import built-in logos from `@hmziqrs/brand-core/brand-icons` (never add `simple-icons` to published kits); keep browser entries lazy (`code-tokenize-browser.ts` loads Shiki and grammars dynamically), gate `tsdown` sourcemaps on `SOURCEMAP=1`, and strip `*.test.*`/`*.spec.*` from `brand-svelte/dist`.
- Never add a component that only presets another component's prop: add a recipe to `packages/brand-roster/families.json` instead (`check:families` fails otherwise).
- Every new piece goes in `packages/brand-roster/pieces.json` with a `family` or `job`, a `role`, keywords in `keywords.ts` when applicable, and a `docs` anchor with demos in `apps/site/src/demos/`.
- Load `code-comments` before writing, editing, or reviewing code; load `antislop-copy` before writing or editing site, README, or product copy.
- When installed, load `test-quality-guardrails`, `test-quality-tdd-agents`, or `test-quality-audit` for tests; `web-spec-audit` for consumer-facing site audits; `astro-i18n` or `sveltekit-paraglide` for localization.
- Load `agent-browser` for browser automation, screenshots, and web-app testing (`agent-browser skills get core`).

## Map

- Published packages: `packages/brand-core`, `packages/brand-textures`, `packages/brand-check`, `packages/brand-astro`, `packages/brand-svelte` (released in that order by `scripts/release.ts`).
- Private catalog: `packages/brand-roster` (pieces, families, markup fixtures, docs metadata).
- Apps & starters: `apps/site` (brand website), `apps/site-deploy`, `boilerplates/astro-app`, `boilerplates/svelte-app`.
- Repo tooling & skills: `scripts/` (checks, generators, release), `skills/` (canonical sources; local `.agents/skills/*/SKILL.md` and `.claude/skills/*/SKILL.md` are gitignored symlinks, `hmziq-brand init` copies for consumers).
