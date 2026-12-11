import { join } from "node:path";
import { brandSite } from "@hmziqrs/brand-core/vite";
import { coreRoot } from "./paths.ts";
import type { ResolvedIcons } from "@hmziqrs/brand-core/vite";
import type { VitePlugin } from "./types.ts";

export function virtualPlugin({
  site,
  root,
  base,
  icons,
}: {
  site?: string;
  root: string;
  base: string;
  icons: ResolvedIcons | false | undefined;
}): VitePlugin {
  const plugin = brandSite({ site, root, base, icons });
  return { ...plugin, name: "hmziq:brand:virtual" };
}

export const siteEnvFile = join(coreRoot, "site-env.d.ts");

export const siteEnvFallback = `declare module "virtual:hmziq/site" {
  export const site: import("@hmziqrs/brand-core/site").Site
  export const icons: { light: boolean } | false
  export const version: string
}
declare module "virtual:hmziq/icons-server" {
  export const dir: string | null
  export const files: string[]
}
`;
