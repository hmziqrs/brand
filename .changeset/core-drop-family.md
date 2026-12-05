---
"@hmziq/brand-core": minor
---

Breaking: @hmziq/brand-core/family is removed; it only re-exported the hmziq preset.

Migrate:
- Import hmziqSites (and the site types) from @hmziq/brand-core/presets/hmziq instead of family from @hmziq/brand-core/family.
- Rename family to hmziqSites, materialForSymbol to hmziqMaterial, and SiteId to HmziqSiteId and FamilyName to HmziqSiteName, all from @hmziq/brand-core/presets/hmziq.
- Import FamilyEntry from @hmziq/brand-core/vocabulary, not from the family module.
- initiativeMaterials keeps its name in @hmziq/brand-core/presets/hmziq.
- SiteId in @hmziq/brand-core/site is now a plain string; site ids are any string.
