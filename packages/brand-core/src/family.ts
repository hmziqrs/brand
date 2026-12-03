// neutral-ignore-start: deprecated re-exports of the opt-in preset, kept for one release
/**
 * Deprecated: the site roster no longer lives in core. A site's family row is
 * site config input (`family` in `defineSite`), empty by default, and hmziq's
 * own roster is the opt-in preset `@hmziq/brand-core/presets/hmziq`.
 *
 * Everything here re-exports that preset for one release so existing imports
 * keep working.
 */

import { hmziqMaterial, hmziqSites, initiativeMaterials as presetMaterials, type HmziqSiteId, type HmziqSiteName } from "./presets/hmziq"
import type { FamilyEntry } from "./vocabulary"

export type { FamilyEntry }

/** @deprecated Import `initiativeMaterials` from `@hmziq/brand-core/presets/hmziq`. */
export const initiativeMaterials = presetMaterials

/** @deprecated Site ids are any string now; the preset's ids are `HmziqSiteId` in `@hmziq/brand-core/presets/hmziq`. */
export type SiteId = HmziqSiteId

/** @deprecated Use `HmziqSiteName` from `@hmziq/brand-core/presets/hmziq`. */
export type FamilyName = HmziqSiteName

/** @deprecated Use `hmziqSites` from `@hmziq/brand-core/presets/hmziq`, or a site's own `family` in its config. */
export const family = hmziqSites

/** @deprecated Use `familyMaterial(symbol, site.family.sites)` from `@hmziq/brand-core/site`, or `hmziqMaterial` from the preset. */
export function materialForSymbol(symbol: string): string | null {
  return hmziqMaterial(symbol)
}
// neutral-ignore-end
