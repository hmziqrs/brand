---
"@hmziq/brand-check": patch
"@hmziq/brand-astro": patch
"@hmziq/brand-svelte": patch
"@hmziq/brand-core": patch
---

Feature: `brand check` has a `scale` rule. Spacing is whole 4px steps and text is a type token: it fails on half steps (`p-1.5`, `-mt-0.5`, `size-3.5`), px or rem padding, margin and gap (`gap-[18px]`) and px or rem text (`text-[13px]`). em, cqw and % geometry, positioning offsets and layout widths pass. The pieces a blog renders follow it now in both kits: footer columns, family and socials, Button (`md` and `lg` gap 8px), Tag, Toc, EmptyNote, SummaryBox, SearchBox, PostContents, PostMeta, ShareBar, PostHeader, CodeBlock and core's code bar, DataTable and core's tables, IconTile, and the changelog blocks. 13 to 15px text is `text-sm`, half steps round up to the next step, and code blocks pad `px-4`. BRAND.md drops the half steps it used to prescribe. A site that wants to keep its own off-scale values can run `brand check --warn scale` while it moves.
Also on the grid now: Byline, LinkBar, ReleaseHead, ReleasePicture, TopicChips, InlineCode (`px-1`, no vertical padding, like BRAND.md's inline code) and the Astro InputGroup. Company logos keep BRAND.md's `size-3.5`.
