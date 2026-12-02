import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";
import node from "@astrojs/node";
import tailwindcss from "@tailwindcss/vite";
import { unified } from "@astrojs/markdown-remark";
import { callout } from "@hmziq/brand-core/markdown/callout";
import { codeMeta } from "@hmziq/brand-core/markdown/code-meta";
import { headingAnchor } from "@hmziq/brand-core/markdown/heading-anchor";
import { table } from "@hmziq/brand-core/markdown/table";

// Here $brand is the kit's source; `bun run new-project` points it at the installed kit.
const brand = fileURLToPath(new URL("../../packages/brand-astro/src", import.meta.url));

export default defineConfig({
  // astro-app renders on demand (docs/kits.md), so Astro Actions, URL params
  // and server islands all work in the starter.
  adapter: node({ mode: "standalone" }),
  output: "server",
  vite: {
    // Core imports its shader textures from JavaScript, which only Vite can load.
    ssr: { noExternal: ["@hmziq/brand-core"] },
    environments: { prerender: { resolve: { noExternal: ["@hmziq/brand-core"] } } },
    resolve: {
      alias: {
        $brand: brand,
      },
    },
    plugins: [tailwindcss()],
  },
  markdown: {
    // Built-in highlighter off: core's Shiki rehype plugin highlights fenced code (docs/content-blocks.md, "Markdown").
    syntaxHighlight: false,
    processor: unified({ rehypePlugins: [headingAnchor, callout, codeMeta, table] }),
  },
});
