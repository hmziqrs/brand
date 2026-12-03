---
"@hmziq/brand-core": patch
---

Fix: an initiative `Mark` at 24px and under wears its metal's flat tone (`ingotTone`) under the scrim and rim, with no texture image, as BRAND.md says. The footer's "More from" row (20px marks) no longer pulls shader textures into a site, so a site ships none unless a page uses one. `ingotStyle` takes `src` as optional and core exports `INGOT_FLAT_MAX` and `ingotTone`.
