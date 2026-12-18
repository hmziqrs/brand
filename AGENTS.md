# AGENTS.md

- Bun only: `bun install`, `bun add`, `bun run <script>`, `bun file.ts`, `bunx`. Never npm, npx, yarn, pnpm or node.
- After every edit run `bun run lint`; before you finish run `bun run check`. Fix what they report; never pass `--fix` or `--write` to a gate.
- No other docs: read the code, its types and the check output.
- Before building UI, load `brand-ui` (`skills/brand-ui/SKILL.md`) and run `bunx hmziq-brand find "<need>" --compact` and `bunx hmziq-brand show <Name>`; import primitives directly by subpath instead of reading `pieces.json` or hand-rolling markup.
- Never add a component that only presets another component's prop: add a recipe to `packages/brand-roster/families.json` instead (`check:families` fails otherwise).
- Every new piece needs a `family` or `job`, a `role`, keywords in `packages/brand-roster/keywords.ts` when applicable, and a `docs` anchor with demos in `apps/site/src/demos/`.
- Load `code-comments` before writing, editing, or reviewing code; load `antislop-copy` before writing or editing site, README, or product copy.
- Load `test-quality-guardrails`, `test-quality-tdd-agents`, or `test-quality-audit` for test policy, test writing, or suite audits; load `web-spec-audit` for consumer-facing site audits; load `astro-i18n` or `sveltekit-paraglide` for localization work. These skills are in `~/.agents/skills/` from `hmziqrs/ai@b817afe`.
- Load `agent-browser` for browser automation, screenshots, and web-app testing; it is in `~/.agents/skills/` from `vercel-labs/agent-browser`, and `agent-browser skills get core` is its usage guide.
