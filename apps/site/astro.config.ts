import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";
import svelte from "@astrojs/svelte";
import brand from "@hmziqrs/brand-astro/integration";
import { pageImages } from "./scripts/page-images.ts";

const svelteKit = ["@hmziqrs/brand-svelte", "bits-ui", "svelte-sonner"];
const appNavigation = fileURLToPath(new URL("./src/lib/app-navigation.ts", import.meta.url));
const brandSvelte = fileURLToPath(new URL("../../packages/brand-svelte/src/lib", import.meta.url));
const tweakers = fileURLToPath(new URL("../../packages/brand-svelte/src/lib/tweakers", import.meta.url));
const templates = fileURLToPath(new URL("../../packages/brand-svelte/src/lib/templates", import.meta.url));

export default defineConfig({
  site: "https://brand.hmziq.rs",
  output: "static",
  trailingSlash: "always",
  redirects: {
    "/blocks/footers/material-footer/": "/blocks/footers/#site-footer",
    "/blocks/footers/dot-footer/": "/blocks/footers/#site-footer",
    "/blocks/footers/glyph-footer/": "/blocks/footers/#site-footer",
    "/blocks/footers/heat-footer/": "/blocks/footers/#site-footer",
    "/blocks/footers/voxel-footer/": "/blocks/footers/#site-footer",
    "/blocks/footers/hatch-footer/": "/blocks/footers/#site-footer",
  },
  devToolbar: { enabled: false },
  integrations: [
    brand({ site: "./src/site.ts", css: "all", check: "error", search: true, extensions: [pageImages()] }),
    svelte(),
  ],
  vite: {
    optimizeDeps: {
      include: [
        "three",
        "three/examples/jsm/geometries/RoundedBoxGeometry.js",
        "three/examples/jsm/lines/Line2.js",
        "three/examples/jsm/lines/LineGeometry.js",
        "three/examples/jsm/lines/LineMaterial.js",
        "three/examples/jsm/lines/LineSegments2.js",
        "three/examples/jsm/lines/LineSegmentsGeometry.js",
        "three/examples/jsm/loaders/SVGLoader.js",
      ],
    },
    resolve: {
      dedupe: ["bits-ui", "runed", "svelte-toolbelt"],
      alias: [
        { find: /^\$app\/navigation$/, replacement: appNavigation },
        { find: "$brand", replacement: brandSvelte },
        { find: "#tweakers", replacement: tweakers },
        { find: "#templates", replacement: templates },
      ],
    },
    ssr: { noExternal: svelteKit },
    environments: { prerender: { resolve: { noExternal: svelteKit } } },
  },
});
