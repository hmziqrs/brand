/**
 * The hmziq preset: the identity hmziq's own sites share, kept out of the
 * kit's defaults so the kit stays neutral. Opt in per site:
 *
 *   import { defineSite } from "@hmziq/brand-core/site"
 *   import { hmziq } from "@hmziq/brand-core/presets/hmziq"
 *
 *   export default defineSite({ preset: hmziq, id: "blog", url: "https://blog.hmziq.rs" })
 *
 * `preset` merges deeply under the site's own input (the site wins key by
 * key; arrays replace). Spreading works too: `defineSite({ ...hmziq, id, url })`.
 */

import type { SitePreset } from "../site"
import type { FamilyEntry, Social } from "../vocabulary"

/** Initiative material map: each initiative owns one metal; personal sites stay bare (`null`). */
export const initiativeMaterials = {
  freeoxide: "copper-sweep",
  supernsh: "brushed-alloy",
  rustslop: "oxide-bloom",
  oxlabs: "carbon-twill",
} as const

const roster = [
  { id: "hmziq", name: "hmziq", symbol: "Hq", href: "https://hmziq.rs", note: "Personal site", material: null },
  { id: "blog", name: "Blog", symbol: "Bl", href: "https://blog.hmziq.rs", note: "Writing", material: null, maker: "by hmziq" },
  { id: "labs", name: "Labs", symbol: "Lb", href: "https://hmziq.xyz", note: "Experiments", material: null, maker: "by hmziq" },
  { id: "freeoxide", name: "freeoxide", symbol: "Fx", href: "https://freeoxide.com", note: "Open-source Rust", material: initiativeMaterials.freeoxide, maker: "by hmziq" },
  { id: "gpui-starter", name: "gpui-starter", symbol: "Gs", href: "https://gpui-starter.freeoxide.com", note: "Desktop app starter", material: initiativeMaterials.freeoxide, maker: "by freeoxide" },
  { id: "gpui-query", name: "gpui-query", symbol: "Gq", href: "https://gpui-query.freeoxide.com", note: "Data loading for GPUI", material: initiativeMaterials.freeoxide, maker: "by freeoxide" },
  { id: "claude-multi", name: "claude-multi", symbol: "Cm", href: "https://claude-multi.hmziq.xyz", note: "Claude Code, any provider", material: null, maker: "by hmziq" },
  { id: "oxlabs", name: "oxlabs", symbol: "Ox", href: "https://oxlabs.dev", note: "Studio", material: initiativeMaterials.oxlabs, maker: "studio" },
] as const satisfies readonly FamilyEntry[]

/** A site id on the hmziq roster. */
export type HmziqSiteId = (typeof roster)[number]["id"]

/** A site name on the hmziq roster. */
export type HmziqSiteName = (typeof roster)[number]["name"]

/** Every hmziq site, in order: the family row, each site's maker line and icon pack. */
export const hmziqSites: readonly (FamilyEntry & { readonly id: HmziqSiteId; readonly name: HmziqSiteName })[] = roster

/** Marks that aren't sites on the roster but still wear an initiative's metal. */
export const hmziqSymbolMaterials: Readonly<Record<string, string>> = {
  Sn: initiativeMaterials.supernsh,
  Rs: initiativeMaterials.rustslop,
}

/** hmziq's profiles. */
export const hmziqSocials: readonly Social[] = [
  { platform: "github", href: "https://github.com/hmziqrs" },
  { platform: "x", href: "https://x.com/hmziqrs", handle: "hmziqrs" },
  { platform: "linkedin", href: "https://www.linkedin.com/in/hmziqrs" },
]

/**
 * The preset: the family row ("More from hmziq" and every roster site), the
 * author (name, link, the "Hq" mark and the socials, X handle hmziqrs), the
 * site socials (so `twitter:site` and ShareBar's `via` are @hmziqrs), the
 * giant signature, the copyright holder and the roster icon pack. Each roster
 * site's maker line ("by hmziq") comes from its family entry. hmziq's own
 * sites also set `credit: false`, as the maker of the kit.
 */
export const hmziq: SitePreset = {
  family: { title: "More from hmziq", sites: hmziqSites },
  author: { name: "hmziq", href: "https://hmziq.rs", symbol: "Hq", socials: hmziqSocials },
  socials: hmziqSocials,
  signature: "hmziq",
  copyright: { holder: "hmziq" },
  icons: true,
}

/** The default shader material for a mark symbol on the hmziq roster, or `null` for bare marks. */
export function hmziqMaterial(symbol: string): string | null {
  const site = hmziqSites.find((entry) => entry.symbol === symbol)
  if (site) return site.material
  return hmziqSymbolMaterials[symbol] ?? null
}

export default hmziq
