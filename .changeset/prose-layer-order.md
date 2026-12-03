---
"@hmziq/brand-core": patch
---

Fix: `prose.css` states Tailwind's layer order (`properties, theme, base, components, utilities`) before its own `@layer components`, as `glass.css` does. Prose imports it from its script, so Astro can emit it as a stylesheet ahead of the site's Tailwind one; before, its components layer then ranked under `base` and the preflight wiped the post styles unless the site stated the order itself. A site can drop its own `@layer theme, base, components, utilities;` workaround.
