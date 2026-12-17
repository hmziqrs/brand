import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";
import svelte from "@astrojs/svelte";
import brand from "@hmziqrs/brand-astro/integration";

const svelteKit = ["@hmziqrs/brand-svelte", "bits-ui", "svelte-sonner", "mode-watcher"];
const appNavigation = fileURLToPath(new URL("./src/lib/app-navigation.ts", import.meta.url));

export default defineConfig({
  site: "https://brand.hmziq.rs",
  output: "static",
  trailingSlash: "always",
  devToolbar: { enabled: false },
  integrations: [brand({ site: "./src/site.ts", css: "all", check: "error", search: true }), svelte()],
  vite: {
    resolve: { alias: [{ find: /^\$app\/navigation$/, replacement: appNavigation }] },
    ssr: { noExternal: svelteKit },
    environments: { prerender: { resolve: { noExternal: svelteKit } } },
  },
});
