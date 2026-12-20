import { defineConfig } from "tsdown";

export default defineConfig({
  entry: { "integration/index": "integration/index.ts" },
  tsconfig: "integration/tsconfig.json",
  outDir: "dist",
  format: "esm",
  platform: "node",
  fixedExtension: false,
  dts: true,
  clean: true,
  sourcemap: process.env.SOURCEMAP === "1",
  deps: {
    neverBundle: [
      "astro",
      /^astro\//,
      "@hmziqrs/brand-core",
      /^@hmziqrs\/brand-core\//,
      "@tailwindcss/vite",
      "@astrojs/markdown-remark",
    ],
  },
});
