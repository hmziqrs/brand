---
"@hmziq/brand-core": minor
"@hmziq/brand-astro": minor
"@hmziq/brand-svelte": minor
---

Breaking: every footer that ends a page (SiteFooter in each variant, CalmFooter, and the material, dot, glyph, heat, voxel and hatch footers, in both kits) now shows one small credit line after the legal text, "Built with the hmziq brand kit", linked to the kit's repository. `credit` in the site config sets it: `true` (the default), `{ label }` to reword it (the label has to keep naming the kit, or `defineSite` throws), or `false`. A footer's `credit={false}` prop hides it on that footer. The words and link live in `@hmziq/brand-core/credit`.

Migrate:
- Personal use, free: keep `credit` on. The kit's license asks for the credit.
- Personal use without the credit, or any commercial use: get a paid license first (commercial use needs one whether or not the credit shows). With a paid license, set `credit: false` in `defineSite({...})`.
- hmziq's own sites set `credit: false`.
