import { existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { coreRoot, kitRoot } from "./paths.ts";
import type { Site } from "@hmziqrs/brand-core/site";
import type { ResolvedIcons } from "@hmziqrs/brand-core/vite";
import type { AstroIntegrationLogger } from "astro";

export const iconRouteFile = join(kitRoot, "integration/icon-route.ts");

export const ICON_FILES = [
  "favicon.svg",
  "favicon-light.svg",
  "favicon.ico",
  "apple-touch-icon.png",
  "icon-192.png",
  "icon-512.png",
  "maskable-512.png",
  "site.webmanifest",
];

export function resolveIcons({ site, root }: { site: Site; root: string }): ResolvedIcons | false {
  if (site.icons === false) return false;
  if (typeof site.icons !== "object" && !site.entry) return false;
  const dir = typeof site.icons === "object" ? resolve(root, site.icons.dir) : join(coreRoot, "icons", site.id);
  if (!existsSync(dir)) return false;
  const files = readdirSync(dir)
    .filter((name) => ICON_FILES.includes(name))
    .toSorted();
  if (!files.length) return false;
  return { dir, files, light: files.includes("favicon-light.svg") };
}

export function injectIconRoutes({
  icons,
  publicDir,
  injectRoute,
  logger,
}: {
  icons: ResolvedIcons;
  publicDir: URL;
  injectRoute: (route: { pattern: string; entrypoint: string | URL; prerender?: boolean }) => void;
  logger: AstroIntegrationLogger;
}): string[] {
  const publicPath = fileURLToPath(publicDir);
  const served: string[] = [];
  const clashes: string[] = [];
  for (const name of icons.files) {
    if (existsSync(join(publicPath, name))) {
      clashes.push(name);
      continue;
    }
    injectRoute({
      pattern: `/${name}`,
      entrypoint: pathToFileURL(join(kitRoot, "integration/routes", `${name}.ts`)),
      prerender: true,
    });
    served.push(name);
  }
  if (clashes.length) {
    logger.warn(
      `public/ already has ${clashes.join(", ")}, so the brand icon pack's ${clashes.length === 1 ? "copy is" : "copies are"} not served. Delete ${clashes.length === 1 ? "it" : "them"} from public/ to use the pack, or set icons: false.`,
    );
  }
  return served;
}
