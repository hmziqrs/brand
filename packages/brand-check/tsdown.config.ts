import { chmodSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig, type UserConfig } from "tsdown";

const REGISTRY_FILES = [
  "cli-registry-families.json",
  "cli-registry-index.json",
  "cli-registry-pieces.json",
  "cli-registry-pages.json",
  "cli-registry-types.json",
];

const SHEBANG = "#!/usr/bin/env node\n";

export default defineConfig((options): UserConfig[] => {
  const outDir = typeof options.outDir === "string" ? options.outDir : "dist";
  const shared: UserConfig = {
    format: "esm",
    platform: "node",
    target: "node22",
    fixedExtension: false,
    sourcemap: process.env.SOURCEMAP === "1",
    deps: {
      neverBundle: ["@hmziqrs/brand-core", "htmlparser2", "picomatch"],
    },
    outDir,
    clean: false,
  };

  return [
    {
      ...shared,
      entry: { index: "index.ts" },
      dts: true,
    },
    {
      ...shared,
      entry: { "bin/hmziq-brand": "bin/brand.ts" },
      dts: false,
      copy: [
        { from: "../../skills", to: outDir },
        ...REGISTRY_FILES.map((file) => ({
          from: `../brand-roster/${file}`,
          to: outDir,
        })),
      ],
      hooks: {
        "build:done": () => {
          const binPath = join(outDir, "bin/hmziq-brand.js");
          const binSource = readFileSync(binPath, "utf8");
          if (!binSource.startsWith("#!")) writeFileSync(binPath, `${SHEBANG}${binSource}`);
          chmodSync(binPath, 0o755);
        },
      },
    },
  ];
});
