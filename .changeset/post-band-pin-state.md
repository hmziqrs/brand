---
"@hmziq/brand-astro": patch
"@hmziq/brand-svelte": patch
---

Fix: PostHeader `coverMode="band"` pins as a state, not a scroll position. The moment the band pins under the nav, the title strip, the fading picture and the nav glass switch over a 200ms fade (none with reduced motion), and switch back the moment the end of the post pulls the band away. Before, they were scrubbed by the scroll, so stopping mid-way left a half-faded title and two half blurs. The picture's drift still follows the scroll.
