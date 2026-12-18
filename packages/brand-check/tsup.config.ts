import { cpSync } from "node:fs";
import { join } from "node:path";
import { defineConfig, type Options } from "tsup";

export default defineConfig((options): Options[] => {
  const outDir = options.outDir ?? "dist";
  return [
    {
      entry: { index: "index.ts" },
      format: "esm",
      target: "node22",
      dts: true,
      splitting: false,
      sourcemap: true,
      external: ["@hmziqrs/brand-core", "htmlparser2", "picomatch"],
      outDir,
      clean: false,
      onSuccess() {
        cpSync("../../skills", join(outDir, "skills"), { recursive: true });
        cpSync("../brand-roster/cli-registry-index.json", join(outDir, "cli-registry-index.json"));
        cpSync("../brand-roster/cli-registry-details.json", join(outDir, "cli-registry-details.json"));
        return Promise.resolve();
      },
    },
    {
      entry: { "bin/hmziq-brand": "bin/brand.ts" },
      format: "esm",
      target: "node22",
      splitting: true,
      sourcemap: true,
      external: ["@hmziqrs/brand-core", "htmlparser2", "picomatch"],
      outDir,
      clean: false,
      banner: { js: "#!/usr/bin/env node" },
    },
  ];
});
