---
"@hmziq/brand-astro": patch
"@hmziq/brand-svelte": patch
---

Fix: the rest of both kits is on the 4px grid and the type scale: app blocks, live widgets, pull quotes, CV, pricing and docs pieces, the Starwind and shadcn-svelte stock ui, the boilerplates and the site. Half steps round up to the next step, px and rem text is a type token (`text-xs` to `text-8xl`, `text-xl md:text-2xl` for 22 and 26px). Company logos keep `size-3.5`. BRAND.md and APP-BLOCKS.md no longer prescribe half steps or px text. `bun run check:scale` runs the scale rule on the kit and is part of `bun run check`.
