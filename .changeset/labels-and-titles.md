---
"@hmziq/brand-astro": minor
"@hmziq/brand-svelte": minor
"@hmziq/brand-core": minor
---

Breaking: small labels are sentence case, and nothing sits above a page's h1. Every mono, uppercase or letter-spaced label in both kits now uses core's recipes: `type.label` for group names (footer columns, "On this page", "Written by", "Contents"), `type.kicker` for the one short line a section h2 may have, `type.small` and `type.number`. Mono is for code only. Text that sat above an h1 moved: hero eyebrows render under the lede, the 404 page's status line is gone, and kickers over page titles became notes under the lede. PageIntro and Hero take `title`, `accent` and `lede` as props (the `title` and `lede` slots work for one release), PageIntro adds `note` and `size`, and EmptyState takes `lede` and `as` (`description` deprecated). `bun run check:labels` and `brand check` enforce the rule.

Migrate:
- Replace any `font-mono ... uppercase` or `tracking-[...] uppercase` label in your pages with `type.label`, `type.kicker` or `type.small` from `@hmziq/brand-core/recipes`, in sentence case.
- Move anything above a page's h1 (a tag, a date, a version, a "Latest release" line) into the lede or under it.
- `<PageIntro><Fragment slot="title">T</Fragment><Fragment slot="lede">L</Fragment></PageIntro>` becomes `<PageIntro title="T" lede="L" />`; the same for Hero, BlogIndex and MagazineIndex.
- On EmptyState, `description` becomes `lede`.
- Run `bunx brand check` (or `bun run check:labels` in the brand repo) until it reports nothing.
