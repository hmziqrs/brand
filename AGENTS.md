# AGENTS.md

Judgment calls the checks can't make. `bun run lint` and `bun run check` enforce the rest; fix what they report.

## Before you start
- Read and follow `/Users/hmziq/.agents/skills/code-comments/SKILL.md` (zero comments by default). When driving a browser, also `/Users/hmziq/.agents/skills/agent-browser/SKILL.md`.
- Bun only: `bun install`, `bun add`, `bun run <script>`, `bun file.ts`, `bunx`. Never npm, npx, yarn, pnpm or node.
- Each package's and starter's `README.md` is its contract. `docs/integration.md` is how a site adopts the Astro kit. Leave `explorations/` alone unless the owner asks.

## Which kit
- The Svelte kit's Storybook is the reference. Where the Svelte and Astro kits differ, Svelte is right.
- The Astro kit is for content and marketing sites. App UI (dashboard, settings, tables, auth) is Svelte-only and is never ported to Astro. Stock ui (Button, Tabs, Input…) keeps its Starwind twin.
- A new shared piece goes into both kits, `packages/brand-roster/pieces.json` (read `pieces.schema.json` first) and a props type in `@hmziq/brand-core/props`. A piece in one kit only carries `pending` or `decision`.
- Framework-free logic (tones, rings, logo recipe, scroll spy, code theme, theme, page lifecycle) lives in `@hmziq/brand-core` and is imported, never copied.
- The brand's changes to stock components apply to both kits. After any shadcn-svelte CLI add, check that it didn't revert them.

## Layers
- Core renders nothing. Primitives never render an h1/h2 or a Container. Pieces never render a Container or an h1, and never fix their own width.
- Sections own exactly one Container and render their h2 through SectionHead (title sections render the h1). Templates put one title section first. SiteLayout is the shell.
- Blocks never read the URL or navigate. The page passes the current path in and handles navigation.
- Pieces read defaults from the site config (`defineSite`). Props win.

## Look
- Materials are surfaces, never pictures. Use them behind a real product visual, as a full-width band behind frosted glass, or as a whole MaterialCard with words on glass. Never as a cover, thumbnail or fake screen. A card that needs a picture gets a real one (UI sketch, line drawing, icon) or none.
- 1:1 between kits means the same words and the same computed styles. Check both in the same round, and diff the rendered twins: a page that loads unstyled has failed.
- A surface you design rather than copy has no twin to diff against. Measure it from the rendered reference first, or get the owner's sign-off.
- Tweakers keep the old lab's behavior: localStorage keys `brand-lattice-tweaks`, `brand-ring-tweaks` and `brand-logo-tweaks` (old `hmziq-*` keys carried over once), merge-only clamped paste, `CSS.supports('color', …)` validation, `URL.createObjectURL` downloads, and pause/seed controls.

## Verify
- `bun run lint` after each edit, then `bun run check`. A `brand-check-ignore-next-line <rule>` needs a reason the brand allows. Never pass `--fix` or `--write` to a gate.
- `bun run compare` needs four servers: kit Storybook 6007, astro gallery 4321, svelte-app 5173, astro-app 4322.
