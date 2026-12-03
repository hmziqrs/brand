// Loads the site config at config time, so the integration knows the base path and
// the icon pack before Vite starts.
//
// How: Vite's `runnerImport` (the same loader Astro uses for astro.config.ts), taken
// from the Vite that the site's Astro depends on. It handles TypeScript, extensionless
// relative imports and tsconfig-free modules; packages stay external and load with
// Node. When Vite can't be found, a plain `import()` runs instead (Bun and Node 22.18+
// strip types; Node needs explicit `.ts` extensions then). If both fail the integration
// logs why and carries on without the config: no base from the site, no icon routes.
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { kitRoot } from "./paths.js";

/**
 * A roster id rather than a module path: no slash and no dot.
 * @param {string} site
 */
export const isRosterId = (site) => !/[/\\.]/.test(site);

/** @param {string} root @returns {Promise<any>} */
async function viteFor(root) {
  for (const base of [join(root, "package.json"), join(kitRoot, "package.json")]) {
    try {
      const astroPkg = createRequire(base).resolve("astro/package.json");
      const vitePkgPath = createRequire(astroPkg).resolve("vite/package.json");
      const vitePkg = JSON.parse(readFileSync(vitePkgPath, "utf8"));
      const entry = typeof vitePkg.exports?.["."] === "string" ? vitePkg.exports["."] : (vitePkg.exports?.["."]?.import ?? vitePkg.exports?.["."]?.default ?? vitePkg.module);
      return await import(pathToFileURL(join(dirname(vitePkgPath), entry)).href);
    } catch {
      // try the next base
    }
  }
  return null;
}

/**
 * @param {{ site?: string; root: string; logger: import("astro").AstroIntegrationLogger }} input
 * @returns {Promise<{ file: string | null; site: import("@hmziq/brand-core/site").Site | null; dependencies: string[] }>}
 */
export async function loadSite({ site, root, logger }) {
  if (!site || isRosterId(site)) {
    try {
      const { defineSite } = await import("@hmziq/brand-core/site");
      if (!site) return { file: null, site: defineSite({ id: "example", url: "https://example.com" }), dependencies: [] };
      // neutral-ignore-start: the deprecated roster-id shortcut reads the opt-in preset
      const { hmziq, hmziqSites } = await import("@hmziq/brand-core/presets/hmziq");
      const entry = hmziqSites.find((e) => e.id === site);
      if (!entry) throw new Error(`"${site}" is not a roster id. Pass a path to a site module instead.`);
      logger.warn(`brand({ site: "${site}" }): a roster id is deprecated. Write a site module with defineSite({ preset, id, url }) and pass its path.`);
      return { file: null, site: defineSite({ preset: hmziq, id: entry.id, url: entry.href }), dependencies: [] };
      // neutral-ignore-end
    } catch (error) {
      if (error instanceof Error && error.message.includes("roster id")) throw error;
      logger.warn(`Could not load @hmziq/brand-core/site (${error instanceof Error ? error.message : error}). Build core first.`);
      return { file: null, site: null, dependencies: [] };
    }
  }
  const file = isAbsolute(site) ? site : resolve(root, site);
  if (!existsSync(file)) throw new Error(`@hmziq/brand-astro: the site module ${file} does not exist.`);

  /** @type {string[]} */
  const errors = [];
  const vite = await viteFor(root);
  if (vite?.runnerImport) {
    try {
      const { module, dependencies } = await vite.runnerImport(file, { root, logLevel: "silent" });
      return { file, site: check(module, site), dependencies: [file, ...(dependencies ?? [])] };
    } catch (error) {
      if (error instanceof SiteShapeError) throw error;
      errors.push(`Vite: ${error instanceof Error ? error.message : error}`);
    }
  }
  try {
    const module = await import(`${pathToFileURL(file).href}?t=${Date.now()}`);
    return { file, site: check(module, site), dependencies: [file] };
  } catch (error) {
    if (error instanceof SiteShapeError) throw error;
    errors.push(`import(): ${error instanceof Error ? error.message : error}`);
  }
  logger.info(`Could not load ${site} at config time, so the base path and icon pack are not read from it.\n  ${errors.join("\n  ")}`);
  return { file, site: null, dependencies: [file] };
}

class SiteShapeError extends Error {}

/**
 * @param {any} module
 * @param {string} name
 * @returns {import("@hmziq/brand-core/site").Site}
 */
function check(module, name) {
  const site = module?.default;
  if (!site || typeof site !== "object" || typeof site.link !== "function") {
    throw new SiteShapeError(`@hmziq/brand-astro: ${name} must default-export defineSite({...}) from @hmziq/brand-core/site.`);
  }
  return site;
}
