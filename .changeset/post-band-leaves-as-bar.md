---
"@hmziq/brand-astro": patch
"@hmziq/brand-svelte": patch
---

Fix: PostHeader `coverMode="band"`: at the end of the post the band leaves as the glass bar it became. Before, it went back to its unpinned look the moment the end of its stage pulled it off its pin, so the picture faded back in and showed raw under the nav while the band scrolled away. The nav's glass still comes back as soon as the band leaves its pin.
