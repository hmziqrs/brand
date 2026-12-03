// The brand kit as one Astro integration (entry: ./index.js, types: ./index.d.ts):
//
//   import brand from "@hmziq/brand-astro/integration";
//   export default defineConfig({ integrations: [brand({ site: "./src/site.ts" })] });
//
// It serves the site config as `virtual:hmziq/site`, sets `base` from it, lists only
// the kit files the site uses for Tailwind, puts the brand Markdown plugins on, serves
// the icon pack, ships only the shader textures pages name, and checks built pages.
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { checkBuiltHtml } from "./check.js";
import { iconRouteFile, injectIconRoutes, resolveIcons } from "./icons.js";
import { loadSite } from "./load-site.js";
import { brandMarkdown } from "./markdown.js";
import { parseOptions } from "./options.js";
import { resolveFrom } from "./paths.js";
import { brandAliases } from "./import-graph.js";
import { createSources, missingSources, sourcesPlugin } from "./sources.js";
import { guardStaleCore } from "./stale-core.js";
import { copyTextures } from "./textures.js";
import { siteEnvFallback, siteEnvFile, virtualPlugin } from "./virtual.js";
import { versionNotice } from "./version-notice.js";

const NAME = "@hmziq/brand-astro";
const LIBRARIES = ["@hmziq/brand-core", "@hmziq/brand-astro"];

/** "/docs/" and "/docs" are the same base. @param {string | undefined} base */
const sameBase = (base) => `/${(base ?? "/").replace(/^\/+|\/+$/g, "")}`.replace(/^\/$/, "/");

/**
 * Every plugin in a Vite plugins option, nested arrays flattened.
 * @param {unknown} list
 * @returns {{ name?: string }[]}
 */
function flatPlugins(list) {
  if (!Array.isArray(list)) return list && typeof list === "object" ? [/** @type {{ name?: string }} */ (list)] : [];
  return list.flatMap(flatPlugins);
}

/**
 * @param {import("./index.js").BrandOptions} input
 * @returns {import("astro").AstroIntegration}
 */
export default function brand(input) {
  const options = parseOptions(input);
  /** @type {import("@hmziq/brand-core/site").Site | null} */
  let site = null;
  /** @type {import("./sources.js").SourcesState | null} */
  let sources = null;
  let onDemand = false;
  let root = "";
  /** @type {import("astro").AstroConfig | null} */
  let astroConfig = null;

  /**
   * @param {"brand:setup" | "brand:build:done"} hook
   * @param {import("./index.js").BrandSetupContext | import("./index.js").BrandBuildDoneContext} context
   */
  async function runExtensions(hook, context) {
    for (const extension of options.extensions) {
      const run = extension.hooks[hook];
      if (typeof run === "function") await run(/** @type {any} */ (context));
    }
  }

  return {
    name: NAME,
    hooks: {
      "astro:config:setup": async ({ config, command, updateConfig, addWatchFile, injectRoute, createCodegenDir, logger }) => {
        astroConfig = config;
        root = fileURLToPath(config.root);
        const srcDir = fileURLToPath(config.srcDir);
        const codegen = createCodegenDir();
        const codegenDir = fileURLToPath(codegen);

        guardStaleCore({ command: command === "build" ? "build" : "dev", logger });
        if (command === "dev" || command === "build") versionNotice({ codegenDir, logger });

        // The site config: base path and icon pack come from it.
        const loaded = await loadSite({ site: options.site, root, logger });
        site = loaded.site;
        for (const file of loaded.dependencies) addWatchFile(file);

        /** @type {Record<string, any>} */
        const update = {};
        if (site) {
          const fromSite = sameBase(site.basePath);
          const fromAstro = sameBase(config.base);
          if (fromAstro === "/" && fromSite !== "/") update.base = site.basePath;
          else if (fromAstro !== "/" && fromSite !== "/" && fromAstro !== fromSite) {
            throw new Error(`${NAME}: astro.config base is "${config.base}" but the site config's basePath is "${site.basePath}". Set one of them, or make them match.`);
          } else if (fromAstro !== "/" && fromSite === "/") {
            logger.warn(`astro.config base is "${config.base}" but the site config has no basePath, so site.link() leaves the base off. Set basePath: "${config.base}" in the site config instead.`);
          }
        }
        const base = update.base ?? config.base;

        /** @type {string[]} */
        const extraSources = [];
        /** @type {any[]} */
        const extensionPlugins = [];
        await runExtensions("brand:setup", {
          site,
          config,
          command,
          options,
          codegenDir: codegen,
          logger,
          addSource: (path) => extraSources.push(path),
          addVitePlugin: (plugin) => extensionPlugins.push(plugin),
          injectRoute,
        });

        // Icon pack routes.
        /** @type {import("@hmziq/brand-core/vite").ResolvedIcons | false | undefined} */
        let icons = undefined;
        if (!options.icons) icons = false;
        else if (site) {
          icons = resolveIcons({ site, root });
          if (icons) {
            const served = injectIconRoutes({ icons, publicDir: config.publicDir, injectRoute, logger });
            icons = { ...icons, files: served };
          } else if (site.icons !== false) {
            logger.info(`No icon pack for "${site.id}" (core icons/${site.id}/ or site.icons.dir), so no icon routes.`);
          }
        }

        // Tailwind sources: only the kit and core files this site reaches.
        // A site that still imports the kit through its own alias (a Vite `resolve.alias` such as
        // `$brand` pointing at the kit's src, or one named in `aliases`) is followed the same way.
        const aliases = brandAliases({ root, vite: config.vite?.resolve?.alias, extra: options.aliases });
        sources = createSources({ root, srcDir, codegenDir, css: options.css, extra: extraSources, roots: icons ? [iconRouteFile] : [], aliases });
        /** @type {{ find: string; replacement: string }[]} */
        const alias = [{ find: "#brand/styles/sources.css", replacement: sources.file }];
        if (!options.fonts) {
          const fonts = join(codegenDir, "fonts.css");
          writeFileSync(fonts, "/* fonts: false in brand(): the site loads its own faces. */\n");
          alias.push({ find: "#brand/styles/fonts.css", replacement: fonts });
        }

        if (options.markdown) update.markdown = await brandMarkdown(config, logger);

        const plugins = [];
        if (options.tailwind && !flatPlugins(config.vite?.plugins).some((p) => p?.name?.startsWith("@tailwindcss/vite"))) {
          const entry = resolveFrom("@tailwindcss/vite", root);
          if (entry) {
            const tailwind = await import(pathToFileURL(entry).href);
            plugins.push(tailwind.default());
          } else logger.warn("@tailwindcss/vite is not installed: add it, or set tailwind: false and add Tailwind yourself.");
        }
        const { brandTextures } = await import("@hmziq/brand-core/vite");
        plugins.push(brandTextures({ emit: false, path: options.texturesPath }));
        plugins.push(sourcesPlugin({ state: sources, srcDir, command }));
        plugins.push(await virtualPlugin({ site: options.site, root, base, icons }));
        plugins.push(...extensionPlugins);

        update.vite = {
          plugins,
          resolve: { alias },
          // Core is source-shaped ESM that must go through Vite in dev (spike R4); the kit carries .astro files.
          ssr: { noExternal: LIBRARIES },
          environments: { prerender: { resolve: { noExternal: LIBRARIES } } },
        };
        updateConfig(update);
      },

      "astro:config:done": ({ injectTypes }) => {
        injectTypes({
          filename: "brand.d.ts",
          content: existsSync(siteEnvFile) ? `/// <reference path=${JSON.stringify(siteEnvFile)} />\n` : siteEnvFallback,
        });
      },

      "astro:routes:resolved": ({ routes }) => {
        onDemand = routes.some((route) => route.isPrerendered === false && route.origin !== "internal" && route.type !== "redirect");
      },

      "astro:build:done": async ({ dir, pages, logger }) => {
        const { copied, reason } = await copyTextures({ dir, mode: options.textures, path: options.texturesPath, onDemand, logger });
        if (copied.length) logger.info(`Copied ${copied.length} shader ${copied.length === 1 ? "texture" : "textures"}${reason ? ` (${reason})` : ""}.`);

        if (sources) {
          const missing = missingSources(sources);
          if (missing.length) {
            logger.warn(`These kit files loaded but were not in the generated Tailwind sources, so their classes may be missing:\n  ${missing.join("\n  ")}\nImport them by path (#brand/...) from the site. If the site imports the kit through an alias of its own, set it in Vite's resolve.alias or pass brand({ aliases: { "<alias>": "<path to the kit's src>" } }). Or pass css: "all".`);
          }
        }

        if (options.check) await checkBuiltHtml({ dir, root, level: options.check, logger });

        await runExtensions("brand:build:done", { site, config: /** @type {import("astro").AstroConfig} */ (astroConfig), options, dir, pages, logger });
      },
    },
  };
}
