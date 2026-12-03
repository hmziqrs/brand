---
"@hmziq/brand-core": patch
---

Feature: `@hmziq/brand-core/presets/hmziq` holds hmziq's identity as an opt-in preset: the roster (`hmziqSites`, `initiativeMaterials`, `hmziqMaterial`), the family row titled "More from hmziq", the author (name, link, the "Hq" mark, socials with the X handle hmziqrs), the socials, the signature, the copyright holder and the roster icon pack. `defineSite({ preset: hmziq, id, url })` merges it deeply under the site's own input (the site wins key by key, arrays replace); a list of presets works too, and so does spreading. `mergeSite()` and `familyMaterial()` are exported from `/site`, and `FamilyEntry` from `/vocabulary`.
