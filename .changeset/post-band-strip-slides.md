---
"@hmziq/brand-astro": patch
"@hmziq/brand-svelte": patch
---

Fix: PostHeader `coverMode="band"`: when the band pins, the glass strip slides down into place (the band clips it while it waits above) and its title fades in once it lands; on unpin it slides back up. Before, the whole strip faded in.
