import { chmodSync, cpSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig, type Options } from "tsup";

const REGISTRY_FILES = [
  "cli-registry-families.json",
  "cli-registry-index.json",
  "cli-registry-pieces.json",
  "cli-registry-pages.json",
  "cli-registry-types.json",
];

const SHEBANG = "#!/usr/bin/env node\n";

export default defineConfig((options): Options => {
  const outDir = options.outDir ?? "dist";
  return {
    entry: {
      index: "index.ts",
      "bin/hmziq-brand": "bin/brand.ts",
    },
    format: "esm",
    target: "node22",
    dts: { entry: { index: "index.ts" } },
    splitting: true,
    sourcemap: true,
    external: ["@hmziqrs/brand-core", "htmlparser2", "picomatch"],
    outDir,
    clean: false,
    onSuccess() {
      const binPath = join(outDir, "bin/hmziq-brand.js");
      const binSource = readFileSync(binPath, "utf8");
      if (!binSource.startsWith("#!")) writeFileSync(binPath, `${SHEBANG}${binSource}`);
      chmodSync(binPath, 0o755);
      cpSync("../../skills", join(outDir, "skills"), { recursive: true });
      for (const file of REGISTRY_FILES) {
        cpSync(`../brand-roster/${file}`, join(outDir, file));
      }
      return Promise.resolve();
    },
  };
});
