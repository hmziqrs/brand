import { defineConfig } from "astro/config";
import node from "@astrojs/node";
import brand from "@hmziq/brand-astro/integration";

export default defineConfig({
  // astro-app renders on demand (docs/kits.md), so Astro Actions, URL params
  // and server islands all work in the starter.
  adapter: node({ mode: "standalone" }),
  output: "server",
  // brand() adds Tailwind, the brand Markdown plugins (Astro's highlighter off),
  // core's noExternal, the site config from src/site.ts and the icon pack.
  // css "all": the /kit gallery renders every piece.
  integrations: [brand({ site: "./src/site.ts", css: "all" })],
});
