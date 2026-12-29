import { defineConfig } from "astro/config";
import node from "@astrojs/node";
import brand from "@hmziqrs/brand-astro/integration";

export default defineConfig({
  site: "https://example.com",
  adapter: node({ mode: "standalone" }),
  output: "server",
  prefetch: { defaultStrategy: "hover" },
  devToolbar: { enabled: false },
  integrations: [brand({ site: "./src/site.ts", css: "all", check: "error", search: true })],
  vite: {
    optimizeDeps: {
      exclude: ["simple-icons"],
    },
    build: {
      assetsInlineLimit: (filePath) => (filePath.endsWith(".woff2") || filePath.endsWith(".woff") ? false : undefined),
    },
  },
});
