import { family } from "@hmziq/brand-core/family";

export type BrandSite = { id: string; name: string; symbol: string; href: string; note: string; live: boolean };

const planned: BrandSite[] = [
  { id: "supernsh", name: "supernsh", symbol: "Sn", href: "https://supernsh.dev", note: "Libraries for Native Shell apps", live: false },
  { id: "rustslop", name: "rustslop", symbol: "Rs", href: "https://rustslop.com", note: "Initiative", live: false },
];

/** Every site the identity is for, the ones without a website yet included. */
export const sites: BrandSite[] = [...family.map((site) => ({ ...site, live: true })), ...planned];

export const pick = (ids: string[]) => ids.map((id) => sites.find((site) => site.id === id)!);

export const host = (site: BrandSite) => new URL(site.href).host;
