---
"@hmziq/brand-astro": patch
"@hmziq/brand-svelte": patch
---

Fix: PostHeader `coverMode="band"`: pinned, the nav and the title strip are one glass. The picture fades out as the band pins, the strip's blur runs up under the nav and the nav's own glass clears, so the body blurs through both as a single bar with no seam where two blurs meet. Before, the picture stayed blurred in the nav above a solid title strip.
