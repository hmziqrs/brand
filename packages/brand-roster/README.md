# brand-roster — the roster of kit pieces

This private package holds the roster that the kit tools read. It is never published.

- `pieces.json`: one entry per piece the kits ship, with its file in each kit, its group and its props contract in `@hmziq/brand-core/props`.
- `pieces.schema.json`: the JSON schema for `pieces.json`. Read it before editing the roster.
- `markup-fixtures.json`: the props each shared piece renders with in `check:markup` and `check:visual`.

Readers: the gates and generators in `scripts/` (`check-parity.ts`, `check-markup.ts`, `check-visual.ts`, `compare.ts`, `generate-registries.ts`, `registry-lib.ts`), the website (`apps/site`, which imports `@hmziq/brand-roster/pieces.json`), and the `kit/visual` harness pages in both starters.

AGENTS.md rule: every Svelte story file belongs to a roster entry. `bun run check:parity` enforces it and validates `pieces.json` against `pieces.schema.json`.
