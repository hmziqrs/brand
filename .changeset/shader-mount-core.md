---
"@hmziq/brand-core": patch
"@hmziq/brand-svelte": patch
"@hmziq/brand-astro": patch
---

Fix: ShaderMaterial's page lifecycle lives in `@hmziq/brand-core/shaders/mount`; the Astro twin wires it through `mountEach` instead of page-load listeners, and both twins share one implementation.
