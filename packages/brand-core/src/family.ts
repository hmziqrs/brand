/** Initiative material map: each initiative owns one metal; personal sites stay bare (`null`). */
export const initiativeMaterials = {
  freeoxide: "copper-sweep",
  supernsh: "brushed-alloy",
  rustslop: "oxide-bloom",
  oxlabs: "carbon-twill",
} as const

export const family = [
  { id: "hmziq", name: "hmziq", symbol: "Hq", href: "https://hmziq.rs", note: "Personal site", material: null },
  { id: "blog", name: "Blog", symbol: "Bl", href: "https://blog.hmziq.rs", note: "Writing", material: null },
  { id: "labs", name: "Labs", symbol: "Lb", href: "https://hmziq.xyz", note: "Experiments", material: null },
  { id: "freeoxide", name: "freeoxide", symbol: "Fx", href: "https://freeoxide.com", note: "Open-source Rust", material: initiativeMaterials.freeoxide },
  { id: "gpui-starter", name: "gpui-starter", symbol: "Gs", href: "https://gpui-starter.freeoxide.com", note: "Desktop app starter", material: initiativeMaterials.freeoxide },
  { id: "gpui-query", name: "gpui-query", symbol: "Gq", href: "https://gpui-query.freeoxide.com", note: "Data loading for GPUI", material: initiativeMaterials.freeoxide },
  { id: "claude-multi", name: "claude-multi", symbol: "Cm", href: "https://claude-multi.hmziq.xyz", note: "Claude Code, any provider", material: null },
  { id: "oxlabs", name: "oxlabs", symbol: "Ox", href: "https://oxlabs.dev", note: "Studio", material: initiativeMaterials.oxlabs },
] as const

export type FamilyName = (typeof family)[number]["name"]

const extraSymbolMaterials: Record<string, string> = {
  Sn: initiativeMaterials.supernsh,
  Rs: initiativeMaterials.rustslop,
}

/** Resolves the default initiative shader material for a two-letter mark symbol, or `null` for bare personal/custom marks. */
export function materialForSymbol(symbol: string): string | null {
  const site = family.find((entry) => entry.symbol === symbol)
  if (site) return site.material
  return extraSymbolMaterials[symbol] ?? null
}
