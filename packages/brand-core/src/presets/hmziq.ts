import type { SitePreset } from "../site.ts";
import type { FamilyEntry, Social } from "../vocabulary.ts";

export const initiativeMaterials = {
  freeoxide: "copper-sweep",
  supernsh: "brushed-alloy",
  rustslop: "oxide-bloom",
  oxlabs: "carbon-twill",
} as const;

const roster = [
  { id: "hmziq", name: "hmziq", symbol: "Hq", href: "https://hmziq.rs", note: "Personal site", material: null },
  {
    id: "blog",
    name: "Blog",
    symbol: "Bl",
    href: "https://blog.hmziq.rs",
    note: "Writing",
    material: null,
    maker: "by hmziq",
  },
  {
    id: "labs",
    name: "Labs",
    symbol: "Lb",
    href: "https://hmziq.xyz",
    note: "Experiments",
    material: null,
    maker: "by hmziq",
  },
  {
    id: "freeoxide",
    name: "freeoxide",
    symbol: "Fx",
    href: "https://freeoxide.com",
    note: "Open-source Rust",
    material: initiativeMaterials.freeoxide,
    maker: "by hmziq",
  },
  {
    id: "gpui-starter",
    name: "gpui-starter",
    symbol: "Gs",
    href: "https://gpui-starter.freeoxide.com",
    note: "Desktop app starter",
    material: initiativeMaterials.freeoxide,
    maker: "by freeoxide",
  },
  {
    id: "gpui-query",
    name: "gpui-query",
    symbol: "Gq",
    href: "https://gpui-query.freeoxide.com",
    note: "Data loading for GPUI",
    material: initiativeMaterials.freeoxide,
    maker: "by freeoxide",
  },
  {
    id: "claude-multi",
    name: "claude-multi",
    symbol: "Cm",
    href: "https://claude-multi.hmziq.xyz",
    note: "Claude Code, any provider",
    material: null,
    maker: "by hmziq",
  },
  {
    id: "oxlabs",
    name: "oxlabs",
    symbol: "Ox",
    href: "https://oxlabs.dev",
    note: "Studio",
    material: initiativeMaterials.oxlabs,
    maker: "studio",
  },
] as const satisfies readonly FamilyEntry[];

export type HmziqSiteId = (typeof roster)[number]["id"];

export type HmziqSiteName = (typeof roster)[number]["name"];

export const hmziqSites: readonly (FamilyEntry & { readonly id: HmziqSiteId; readonly name: HmziqSiteName })[] = roster;

export const hmziqSymbolMaterials: Readonly<Record<string, string>> = {
  Sn: initiativeMaterials.supernsh,
  Rs: initiativeMaterials.rustslop,
};

export const hmziqSocials: readonly Social[] = [
  { platform: "github", href: "https://github.com/hmziqrs" },
  { platform: "x", href: "https://x.com/hmziqrs", handle: "hmziqrs" },
  { platform: "linkedin", href: "https://www.linkedin.com/in/hmziqrs" },
];

export const hmziq: SitePreset = {
  family: { title: "More from hmziq", sites: hmziqSites },
  author: { name: "hmziq", href: "https://hmziq.rs", symbol: "Hq", socials: hmziqSocials },
  socials: hmziqSocials,
  signature: "hmziq",
  copyright: { holder: "hmziq" },
  icons: true,
};

export function hmziqMaterial(symbol: string): string | null {
  const site = hmziqSites.find((entry) => entry.symbol === symbol);
  if (site) return site.material;
  return hmziqSymbolMaterials[symbol] ?? null;
}

export function rosterSite(id: string): { preset: SitePreset; id: string; url: string } | undefined {
  const entry = hmziqSites.find((e) => e.id === id);
  return entry && { preset: hmziq, id: entry.id, url: entry.href };
}

export function rosterSiteModule(define: string, coreDir: string, id: string): string | undefined {
  const site = rosterSite(id);
  if (!site) return undefined;
  const preset = `${coreDir.replace(/\/$/, "")}/dist/presets/hmziq.js`;
  return `import { defineSite } from ${JSON.stringify(define)};\nimport { hmziq } from ${JSON.stringify(preset)};\nconst site = defineSite({ preset: hmziq, ...${JSON.stringify({ id: site.id, url: site.url })} });\n`;
}

export default hmziq;
