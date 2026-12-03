import { readFileSync } from "node:fs";
import { defineConfig } from "tsup";

// One entry per package.json export, compiled to dist/: the export map points there and
// plain Node must load it (Node refuses to strip types under node_modules).
const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));
const entries = Object.values(pkg.exports as Record<string, string | { default: string }>)
  .map((target) => (typeof target === "string" ? target : target.default))
  .filter((target) => target.startsWith("./dist/"))
  .map((target) => `${target.replace(/^\.\/dist\//, "src/").replace(/\.js$/, "")}.ts`);

export default defineConfig({
  entry: entries,
  format: "esm",
  dts: true,
  splitting: true,
  clean: true,
  sourcemap: true,
  // Dependencies and the optional three peer stay external: they are the
  // consumer's to install, never bundled into core.
  external: ["shiki", "simple-icons", "unist-util-visit", "three"],
  outDir: "dist",
});
