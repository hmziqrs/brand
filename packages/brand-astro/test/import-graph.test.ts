import { describe, expect, it } from "bun:test";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { brandAliases, brandGraph } from "../integration/import-graph.ts";
import { coreRoot, kitRoot, kitSrc } from "../integration/paths.ts";

describe("brandAliases", () => {
  it("keeps Vite aliases that point into the kit and skips the rest", () => {
    const root = tmpdir();
    const found = brandAliases({ root, vite: { $brand: kitSrc, "@": join(root, "src") } });
    expect(found.map((a: { find: string }) => a.find)).toEqual(["$brand"]);
  });

  it("reads the array form and the aliases option", () => {
    const root = tmpdir();
    const found = brandAliases({ root, vite: [{ find: "~kit", replacement: kitSrc }], extra: { "$brand/*": kitSrc } });
    expect(found.map((a: { find: string }) => a.find).toSorted()).toEqual(["$brand", "~kit"]);
  });

  it("keeps aliases that point exactly at the kit or core root", () => {
    const root = tmpdir();
    const found = brandAliases({ root, vite: { $kit: kitRoot, $core: coreRoot } });
    expect(found.map((a: { find: string }) => a.find).toSorted()).toEqual(["$core", "$kit"]);
  });
});

describe("brandGraph", () => {
  it("follows a site file's import through an alias into the kit", () => {
    const root = mkdtempSync(join(tmpdir(), "brand-alias-"));
    try {
      const src = join(root, "src");
      mkdirSync(src);
      writeFileSync(join(src, "page.astro"), `---\nimport Rings from "$brand/components/rings.astro";\n---\n<Rings seed="x" />\n`);
      const aliases = brandAliases({ root, vite: { $brand: kitSrc } });
      const { files } = brandGraph({ root, srcDir: src, aliases });
      expect([...files].some((f: string) => f.endsWith(join("components", "rings.astro")))).toBe(true);
      const without = brandGraph({ root, srcDir: src });
      expect([...without.files].some((f: string) => f.endsWith(join("components", "rings.astro")))).toBe(false);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("resolves aliases inside files reached only through the queue", () => {
    const root = mkdtempSync(join(tmpdir(), "brand-queue-"));
    try {
      const src = join(root, "src");
      mkdirSync(src);
      const entry = join(root, "entry.ts");
      writeFileSync(entry, 'import Rings from "$brand/components/rings.astro";\nexport default Rings;\n');
      const aliases = brandAliases({ root, vite: { $brand: kitSrc } });
      const { files } = brandGraph({ root, srcDir: src, aliases, roots: [entry] });
      expect([...files].some((f: string) => f.endsWith(join("components", "rings.astro")))).toBe(true);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
