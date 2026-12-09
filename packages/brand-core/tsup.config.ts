import { cpSync, readFileSync, rmSync } from "node:fs";
import { defineConfig } from "tsup";

// why: the export map points at dist/, so plain Node must load it; Node refuses to strip types under node_modules.
const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));
const entries = Object.values(pkg.exports as Record<string, string | { default: string }>)
  .map((target) => (typeof target === "string" ? target : target.default))
  .filter((target) => target.startsWith("./dist/"))
  .filter((target) => !target.startsWith("./dist/social-cards/"))
  .map((target) => `${target.replace(/^\.\/dist\//, "src/").replace(/\.js$/, "")}.ts`);

// why: the social card renderers and their fonts live in the repo's assets/ folder, which no package ships.
const socialCards = Object.fromEntries(["parts", "settings", "signed"].map((name) => [`social-cards/${name}`, `../../assets/social/source/${name}.ts`]));
const entry = Object.fromEntries(entries.map((file) => [file.replace(/^src\//, "").replace(/\.ts$/, ""), file]));

export default defineConfig({
  entry: { ...entry, ...socialCards },
  format: "esm",
  dts: true,
  splitting: true,
  clean: true,
  sourcemap: true,
  external: ["shiki", "simple-icons", "unist-util-visit", "three", "uqr", "buffer", "@solana/web3.js", "@solana/spl-token"],
  outDir: "dist",
  onSuccess: () => {
    const fonts = new URL("./fonts/", import.meta.url);
    rmSync(fonts, { recursive: true, force: true });
    cpSync(new URL("../../assets/fonts/", import.meta.url), fonts, { recursive: true });
  },
});
