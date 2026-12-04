---
"@hmziq/brand-core": patch
"@hmziq/brand-svelte": patch
"@hmziq/brand-astro": patch
---

Feature: the step, catalog, surface, project, release, person, commitment and contact-channel data types move to `@hmziq/brand-core/data`; both kits re-export them, so existing imports keep working. Their pieces now take that data through the shared props: `StepCards`, `StepsSection`, `CatalogCard`, `CatalogSection` (with `picked`), `SurfaceBento`, `ProjectRows`, `ProjectsSection`, `ReleaseLoop`, `ContactChannels`, `ContactDirect` (`symbol` also takes `false`), `AboutEssay` and `CommitmentCards`. Svelte `StepCards` and `StepsSection` take `steps` from the shared props, like Astro. Svelte `ContactChannels` renders channels like Astro's: platform marks, summaries, new-tab marks, `data-variant` and the shared focus ring. Svelte `ProjectRows` and `ReleaseLoop` drop the mono from their subtitles and version figures, matching Astro. Svelte `CatalogCard` drops the mono from its tag and value, matching Astro.
