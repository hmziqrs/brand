import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import brand from "@hmziqrs/brand-astro/integration";

export default defineConfig({
  site: "https://brand.hmziq.rs",
  output: "static",
  trailingSlash: "always",
  devToolbar: { enabled: false },
  integrations: [
    brand({ site: "./src/site.ts", css: "all", check: "error" }),
    sitemap({ filter: (page) => !page.includes("/media/raw/") && !page.includes("/tokens/") }),
  ],
});
