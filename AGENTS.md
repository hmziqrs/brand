# AGENTS.md

- Bun only: `bun install`, `bun add`, `bun run <script>`, `bun file.ts`, `bunx`. Never npm, npx, yarn, pnpm or node.
- After every edit run `bun run lint`; before you finish run `bun run check`. Fix what they report; never pass `--fix` or `--write` to a gate.
- No other docs: read the code, its types and the check output.
