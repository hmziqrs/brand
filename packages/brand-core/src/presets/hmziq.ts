import type { SitePreset } from "../site.ts";
import type { FamilyEntry, Social } from "../vocabulary.ts";
import { SCODE_LOGO, SUPERMOTION_LOGO, SUPERNSH_LOGO } from "./hmziq-logos.ts";

export const initiativeMaterials = {
  freeoxide: "copper-sweep",
  supernsh: "brushed-alloy",
  rustslop: "oxide-bloom",
  oxlabs: "carbon-twill",
} as const;

const roster = [
  {
    id: "hmziq",
    name: "hmziq",
    symbol: "Hq",
    href: "https://hmziq.rs",
    note: "Personal site",
    material: null,
  },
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
    id: "gpui-form",
    name: "gpui-form",
    symbol: "Gf",
    href: "https://gpui-form.freeoxide.com",
    note: "Typed forms for GPUI",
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
    id: "supernsh",
    name: "supernsh",
    symbol: "Sn",
    href: "https://supernsh.dev",
    note: "Libraries for Native Shell apps",
    material: initiativeMaterials.supernsh,
    maker: "by hmziq",
    logo: SUPERNSH_LOGO,
  },
  {
    id: "supermotion",
    name: "supermotion",
    symbol: "Sm",
    href: "https://supermotion.fyi",
    note: "Motion for Native Shell apps",
    material: initiativeMaterials.supernsh,
    maker: "by supernsh",
    logo: SUPERMOTION_LOGO,
  },
  {
    id: "scode",
    name: "scode",
    symbol: "Sc",
    href: "https://scode.fyi",
    note: "Code editing for Native Shell apps",
    material: initiativeMaterials.supernsh,
    maker: "by supernsh",
    logo: SCODE_LOGO,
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
  Rs: initiativeMaterials.rustslop,
};

export const hmziqSocials: readonly Social[] = [
  { platform: "github", href: "https://github.com/hmziqrs" },
  { platform: "x", href: "https://x.com/hmziqrs", handle: "hmziqrs" },
  { platform: "linkedin", href: "https://www.linkedin.com/in/hmziqrs" },
];

export const hmziq: SitePreset = {
  family: { sites: hmziqSites },
  author: { name: "hmziq", href: "https://hmziq.rs", symbol: "Hq", socials: hmziqSocials },
  socials: hmziqSocials,
  copyright: { holder: "hmziq" },
  signature: false,
  credit: false,
  footer: { backdrop: "heat" },
  icons: true,
};

export function hmziqMaterial(symbol: string): string | null {
  const site = hmziqSites.find((entry) => entry.symbol === symbol);
  if (site) return site.material;
  return hmziqSymbolMaterials[symbol] ?? null;
}

export default hmziq;
