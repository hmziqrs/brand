import { hmziqSites as family } from "@hmziq/brand-core/presets/hmziq";

export type BrandSite = { id: string; name: string; symbol: string; href: string; note: string; live: boolean };

const planned: BrandSite[] = [
  { id: "supernsh", name: "supernsh", symbol: "Sn", href: "https://supernsh.dev", note: "Libraries for Native Shell apps", live: false },
  { id: "rustslop", name: "rustslop", symbol: "Rs", href: "https://rustslop.com", note: "Initiative", live: false },
];

export const sites: BrandSite[] = [...family.map((site) => ({ ...site, live: true })), ...planned];

export const pick = (ids: string[]) =>
  ids.map((id) => {
    const site = sites.find((item) => item.id === id);
    if (!site) throw new Error(`Site ${id} is missing.`);
    return site;
  });

export const host = (site: BrandSite) => new URL(site.href).host;
