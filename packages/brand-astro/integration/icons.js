// The icon pack, served at the site base by prerendered endpoints: one route per
// file the pack has (favicon.svg, favicon-light.svg, favicon.ico, the PNGs and
// site.webmanifest, whose name and base come from the site config).
import { existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { coreRoot } from "./paths.js";

/** The shared endpoint body; its imports count as used when icons are served. */
export const iconRouteFile = fileURLToPath(new URL("./icon-route.js", import.meta.url));

/** Pack files, each with its route file under integration/routes/. */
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

/**
 * Where the site's pack lives: `site.icons.dir`, or core's `icons/<site.id>/` when
 * the site is in its own family (as a preset's roster sites are).
 * @param {{ site: import("@hmziq/brand-core/site").Site; root: string }} input
 * @returns {import("@hmziq/brand-core/vite").ResolvedIcons | false}
 */
export function resolveIcons({ site, root }) {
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

/**
 * Injects one prerendered route per pack file. Skips (and warns about) files the
 * site's public folder already has, since those would clash.
 * @param {{
 *   icons: import("@hmziq/brand-core/vite").ResolvedIcons;
 *   publicDir: URL;
 *   injectRoute: (route: { pattern: string; entrypoint: string | URL; prerender?: boolean }) => void;
 *   logger: import("astro").AstroIntegrationLogger;
 * }} input
 * @returns {string[]} the files served
 */
export function injectIconRoutes({ icons, publicDir, injectRoute, logger }) {
  const publicPath = fileURLToPath(publicDir);
  /** @type {string[]} */
  const served = [];
  /** @type {string[]} */
  const clashes = [];
  for (const name of icons.files) {
    if (existsSync(join(publicPath, name))) {
      clashes.push(name);
      continue;
    }
    injectRoute({ pattern: `/${name}`, entrypoint: new URL(`./routes/${name}.js`, import.meta.url), prerender: true });
    served.push(name);
  }
  if (clashes.length) {
    logger.warn(`public/ already has ${clashes.join(", ")}, so the brand icon pack's ${clashes.length === 1 ? "copy is" : "copies are"} not served. Delete ${clashes.length === 1 ? "it" : "them"} from public/ to use the pack, or set icons: false.`);
  }
  return served;
}
