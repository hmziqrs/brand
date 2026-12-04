---
"@hmziq/brand-core": patch
"@hmziq/brand-svelte": patch
"@hmziq/brand-astro": patch
---

Feature: `AppPageHeader` takes `breadcrumbs` in both kits, and Svelte's breadcrumb markup matches Astro's. `ExperienceRail` takes `roles` and `FaqSection` takes `faq` as shared props. `KindTag` takes `kind` as a shared prop, and Svelte's `KindTag` spreads attributes and sets `data-kind`, like Astro's. `TerminalLine` takes `line` as a shared prop. `CodeLines` takes `lang` in both kits, and Astro highlights `svelte` as Svelte does. `RowActions` takes `items` as a shared prop, and Svelte's items gain `action`, dispatching the `row-action` event that Astro dispatches. `BookSteps` takes `data` through a new shared `BookStepsProps`.
