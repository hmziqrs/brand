import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { isAbsolute, join, resolve } from "node:path";
import { rosterSite } from "@hmziqrs/brand-core/presets/hmziq";
import { defineSite } from "@hmziqrs/brand-core/site";
import { kitRoot, requireFile } from "./paths.ts";
import type { AstroIntegrationLogger } from "astro";
import type { Site } from "@hmziqrs/brand-core/site";

export const isRosterId = (site: string) => !/[/\\.]/.test(site);

interface ViteRunner {
  runnerImport?: (file: string, options: { root: string; logLevel: "silent" }) => Promise<{ module: unknown; dependencies?: string[] }>;
}

export function viteFor(root: string): ViteRunner | null {
  for (const base of [join(root, "package.json"), join(kitRoot, "package.json")]) {
    try {
      const astroPkg = createRequire(base).resolve("astro/package.json");
      return createRequire(astroPkg)("vite") as ViteRunner;
    } catch {
    }
  }
  return null;
}

export async function importFrom(file: string, root: string): Promise<{ module: unknown; dependencies: string[] }> {
  const vite = viteFor(root);
  if (!vite?.runnerImport) return { module: requireFile(file), dependencies: [] };
  const { module, dependencies } = await vite.runnerImport(file, { root, logLevel: "silent" });
  return { module, dependencies: dependencies ?? [] };
}

export async function loadSite({ site, root, logger }: { site?: string; root: string; logger: AstroIntegrationLogger }): Promise<{ file: string | null; site: Site | null; dependencies: string[] }> {
  if (!site) return { file: null, site: defineSite({ id: "example", url: "https://example.com" }), dependencies: [] };
  if (isRosterId(site)) {
    const input = rosterSite(site);
    if (!input) throw new Error(`"${site}" is not a roster id. Pass a path to a site module instead.`);
    logger.warn(`brand({ site: "${site}" }): a roster id is deprecated. Write a site module with defineSite({ preset, id, url }) and pass its path.`);
    return { file: null, site: defineSite(input), dependencies: [] };
  }
  const file = isAbsolute(site) ? site : resolve(root, site);
  if (!existsSync(file)) throw new Error(`@hmziqrs/brand-astro: the site module ${file} does not exist.`);
  try {
    const { module, dependencies } = await importFrom(file, root);
    return { file, site: check(module, site), dependencies: [file, ...dependencies] };
  } catch (error) {
    if (error instanceof SiteShapeError) throw error;
    logger.info(`Could not load ${site} at config time, so the base path and icon pack are not read from it.\n  ${error instanceof Error ? error.message : String(error)}`);
    return { file, site: null, dependencies: [file] };
  }
}

class SiteShapeError extends Error {}

function check(module: unknown, name: string): Site {
  const site: unknown = module && typeof module === "object" && "default" in module ? module.default : undefined;
  if (!site || typeof site !== "object" || !("link" in site) || typeof site.link !== "function") {
    throw new SiteShapeError(`@hmziqrs/brand-astro: ${name} must default-export defineSite({...}) from @hmziqrs/brand-core/site.`);
  }
  return site as Site;
}
