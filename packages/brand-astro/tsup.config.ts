import { defineConfig } from "tsup";

export default defineConfig({
  entry: { "integration/index": "integration/index.ts" },
  tsconfig: "integration/tsconfig.json",
  outDir: "dist",
  format: "esm",
  dts: true,
  clean: true,
  sourcemap: true,
  external: [
    "astro",
    "astro/*",
    "@hmziqrs/brand-core",
    "@hmziqrs/brand-core/*",
    "@tailwindcss/vite",
    "@astrojs/markdown-remark",
  ],
});
