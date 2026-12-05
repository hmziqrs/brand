import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { unified } from "@astrojs/markdown-remark";
import { brandSite, brandTextures } from "@hmziq/brand-core/vite";
import { headingAnchor } from "@hmziq/brand-core/markdown/heading-anchor";
import { callout } from "@hmziq/brand-core/markdown/callout";
import { codeMeta } from "@hmziq/brand-core/markdown/code-meta";
import { table } from "@hmziq/brand-core/markdown/table";

const core = ["@hmziq/brand-core"];

/**
 * @param {{ site: string; markdown?: boolean; [option: string]: unknown }} options
 * @returns {import("astro").AstroIntegration}
 */
export default function brand(options) {
  return {
    name: "hmziq:brand-copy",
    hooks: {
      "astro:config:setup": ({ config, updateConfig }) => {
        updateConfig({
          ...(options.markdown === false ? {} : { markdown: { syntaxHighlight: false, processor: unified({ rehypePlugins: [headingAnchor, callout, codeMeta, table] }) } }),
          vite: {
            plugins: [tailwindcss(), brandSite({ site: options.site, root: fileURLToPath(config.root) }), brandTextures()],
            ssr: { noExternal: core },
            environments: { prerender: { resolve: { noExternal: core } } },
          },
        });
      },
      "astro:config:done": ({ injectTypes }) => {
        const env = createRequire(import.meta.url).resolve("@hmziq/brand-core/site-env.d.ts");
        injectTypes({ filename: "brand.d.ts", content: '/// <reference path=' + JSON.stringify(env) + ' />\n' });
      },
    },
  };
}
