import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import brand from "@hmziq/brand-astro/integration";

export default defineConfig({
  site: "https://brand.hmziq.rs",
  output: "static",
  trailingSlash: "always",
  devToolbar: { enabled: false },
  integrations: [
    // css "all": the gallery renders every piece. check false: the kit's page
    // rules are for sites built on the kit, not this landing site.
    brand({ site: "./src/site.ts", css: "all", check: false }),
    sitemap({ filter: (page) => !page.includes("/media/raw/") && !page.includes("/variant/") }),
  ],
});
