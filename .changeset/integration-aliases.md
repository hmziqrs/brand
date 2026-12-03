---
"@hmziq/brand-astro": patch
---

Feature: the Tailwind source scan follows a site's own alias into the kit. A Vite `resolve.alias` that points into the kit or core (a legacy `$brand`, say) is followed with no setup, and `brand({ aliases: { "$brand": "./path/to/brand-astro/src" } })` names one Vite can't see. A site on a legacy alias needs no hand-written `@source` lines; the missed-sources warning now names both fixes.
