// The virtual modules (`virtual:hmziq/site`, `virtual:hmziq/icons-server`): core's
// brandSite() Vite plugin, given the icon pack the integration resolved.
import { join } from "node:path";
import { coreRoot } from "./paths.js";

/**
 * @param {{ site?: string; root: string; base: string; icons: import("@hmziq/brand-core/vite").ResolvedIcons | false | undefined }} input
 */
export async function virtualPlugin({ site, root, base, icons }) {
  const { brandSite } = await import("@hmziq/brand-core/vite");
  const plugin = brandSite({ site, root, base, icons });
  return { ...plugin, name: "hmziq:brand:virtual" };
}

/** The type file the integration injects for both virtual modules. */
export const siteEnvFile = join(coreRoot, "site-env.d.ts");

/** Inline copy, used when core has no site-env.d.ts yet. */
export const siteEnvFallback = `declare module "virtual:hmziq/site" {
  export const site: import("@hmziq/brand-core/site").Site
  export const icons: { light: boolean } | false
  export const version: string
}
declare module "virtual:hmziq/icons-server" {
  export const dir: string | null
  export const files: string[]
}
`;
