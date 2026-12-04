---
"@hmziq/brand-core": patch
"@hmziq/brand-svelte": patch
"@hmziq/brand-astro": patch
---

Fix: `ThemeInit`, `SocialIcon`, `ThemedImage` and `FlowSteps` take their props from `@hmziq/brand-core/props` (`FlowStep` builds on the new core `FlowStepData`), Svelte `Tag` types its rest props as HTML attributes, and Svelte `ThemeInit`, `SocialIcon` and `ThemedImage` are exported from the kit index.
