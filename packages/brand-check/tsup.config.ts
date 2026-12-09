import { defineConfig } from "tsup";

export default defineConfig([
  {
    entry: { index: "index.ts" },
    format: "esm",
    target: "node22",
    dts: true,
    splitting: false,
    sourcemap: true,
    external: ["@hmziqrs/brand-core", "htmlparser2", "picomatch"],
    outDir: "dist",
    clean: false,
  },
  {
    entry: { "bin/hmziq-brand": "bin/brand.ts" },
    format: "esm",
    target: "node22",
    splitting: false,
    sourcemap: true,
    external: ["@hmziqrs/brand-core", "htmlparser2", "picomatch"],
    outDir: "dist",
    clean: false,
    banner: { js: "#!/usr/bin/env node" },
    onSuccess: "chmod +x dist/bin/hmziq-brand.js",
  },
]);
