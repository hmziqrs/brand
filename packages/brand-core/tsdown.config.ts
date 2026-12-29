import { readFileSync } from "node:fs";
import { defineConfig } from "tsdown";

// why: the export map points at dist/, so plain Node must load it; Node refuses to strip types under node_modules.
const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));
const social = ["banners", "og", "parts", "settings", "signed", "site-cover", "thumbnail"];
const entry: Record<string, string> = Object.fromEntries(
  Object.values(pkg.exports as Record<string, string | Record<string, string>>)
    .flatMap((target) => (typeof target === "string" ? [target] : Object.values(target)))
    .filter((target) => target.startsWith("./dist/") && target.endsWith(".js"))
    .map((target) => target.replace(/^\.\/dist\//, "").replace(/\.js$/, ""))
    .filter((name) => !name.includes("*") && name !== "inlang-plugin")
    .map((name) => [name, `src/${name}.ts`]),
);
for (const name of social) entry[`social/${name}`] = `./.social/${name}.ts`;

const shared = defineConfig({
  entry,
  format: "esm",
  platform: "node",
  fixedExtension: false,
  dts: true,
  clean: true,
  sourcemap: process.env.SOURCEMAP === "1",
  deps: {
    neverBundle: [
      "shiki",
      "unist-util-visit",
      "three",
      "uqr",
      "buffer",
      "@solana/web3.js",
      "@solana/spl-token",
      "@inlang/paraglide-js",
    ],
    onlyBundle: ["@types/unist", "@types/hast", "@types/mdast"],
  },
  outDir: "dist",
});

export default [
  shared,
  // why: inlang imports a module from a blob URL, so the plugin must be one file with no imports.
  {
    ...shared,
    entry: { "inlang-plugin": "src/inlang-plugin.ts" },
    platform: "neutral",
    clean: false,
    dts: false,
    minify: true,
    deps: { alwaysBundle: [/./], onlyBundle: false },
  },
];
