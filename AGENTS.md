# AGENTS.md

- Bun only: `bun install`, `bun add`, `bun run <script>`, `bun file.ts`, `bunx`. Never npm, npx, yarn, pnpm or node.
- After every edit run `bun run lint`; before you finish run `bun run check`. Fix what they report; never pass `--fix` or `--write` to a gate.
- `bun lint` (`oxlint.config.ts`) limits: `complexity <= 15` (`8` strict), `max-depth <= 3`, `max-params <= 5` (`3` strict), `max-lines-per-function <= 100` (`50` strict), no `any`/`!`/`console` in `**/src/**`.
- No other docs: read the code, its types and the check output.
- Before building UI, load `brand-ui` (`skills/brand-ui/SKILL.md`); use `bunx hmziq-brand find` / `show` and direct subpath imports (`#brand/*`, `@hmziqrs/brand-svelte/*`).
- Never add a component that only presets another component's prop: add a recipe to `packages/brand-roster/families.json` instead (`check:families` fails otherwise).
- Every new piece needs a `family` or `job`, a `role`, keywords in `packages/brand-roster/keywords.ts` when applicable, and a `docs` anchor with demos in `apps/site/src/demos/`.
- Load `code-comments` before writing, editing, or reviewing code; load `antislop-copy` before writing or editing site, README, or product copy.
- When installed, load `test-quality-guardrails`, `test-quality-tdd-agents`, or `test-quality-audit` for tests; `web-spec-audit` for consumer-facing site audits; `astro-i18n` or `sveltekit-paraglide` for localization.
- Load `agent-browser` for browser automation, screenshots, and web-app testing (`agent-browser skills get core`).
