---
"@hmziq/brand-astro": patch
"@hmziq/brand-svelte": patch
---

Fix: PostHeader `coverMode="band"`: once the band pins, the whole band fades to the page ground, not only the title strip. Before, the picture stayed behind the sticky nav, so the nav's glass showed a blurred image above a solid title strip and the two read as separate bars. Now the nav and the title strip sit on one plain surface.
