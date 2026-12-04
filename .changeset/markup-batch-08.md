---
"@hmziq/brand-svelte": patch
---

Fix: Svelte `OutlineCard`, `PageIntro`, `SummaryBox`, `TopicChips` and `CodeBlock` carry the same `data-slot` markers as the Astro ones, `PricingCard` and `PricingCompare` render every billing mode's amount and unit, like the Astro ones.
