import { describe, expect, it } from "bun:test";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { brandAliases, brandGraph, specifiersOf } from "../integration/import-graph.ts";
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
      writeFileSync(
        join(src, "page.astro"),
        `---\nimport Rings from "$brand/components/rings.astro";\n---\n<Rings seed="x" />\n`,
      );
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

  it("traces relative local siblings and their kit imports from extra sources", () => {
    const root = mkdtempSync(join(tmpdir(), "brand-extra-"));
    try {
      const src = join(root, "src");
      const lab = join(root, "og-lab");
      mkdirSync(src);
      mkdirSync(lab);
      const entry = join(lab, "cards.astro");
      const sibling = join(lab, "SignedCard.astro");
      writeFileSync(entry, '---\nimport SignedCard from "./SignedCard.astro";\n---\n<SignedCard />\n');
      writeFileSync(
        sibling,
        '---\nimport Rings from "#brand/components/rings.astro";\nimport Cards from "./cards.astro";\n---\n<Rings seed="og" />\n',
      );
      const { files } = brandGraph({ root, srcDir: src, extra: [entry] });
      expect(files.has(entry)).toBe(true);
      expect(files.has(sibling)).toBe(true);
      expect([...files].some((f: string) => f.endsWith(join("components", "rings.astro")))).toBe(true);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

function traceSite(files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), "brand-trace-"));
  try {
    const src = join(root, "src");
    mkdirSync(src);
    for (const [name, text] of Object.entries(files)) writeFileSync(join(src, name), text);
    const traced: string[] = [];
    for (const file of brandGraph({ root, srcDir: src }).files) traced.push(relative(kitRoot, file));
    return traced;
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const baseline = traceSite({});

function added(files: Record<string, string>) {
  return traceSite(files).filter((file) => !baseline.includes(file));
}

describe("named imports from the kit's barrel", () => {
  it("traces only the named pieces and their dependencies from the bare package name", () => {
    const found = added({
      "page.astro":
        '---\nimport { CopyButton, Tag } from "@hmziqrs/brand-astro";\n---\n<Tag>x</Tag><CopyButton text="x" />\n',
    });
    expect(found).toContain("src/components/tag.astro");
    expect(found).toContain("src/components/copy-button.astro");
    expect(found).toContain("src/components/copy-icons.astro");
    expect(found).not.toContain("src/index.ts");
    expect(found).not.toContain("src/components/rings.astro");
    expect(found).not.toContain("src/blocks/site/cv-page.astro");
  });

  it("narrows #brand/index.ts and the package's index.ts the same way", () => {
    for (const spec of ["#brand/index.ts", "#brand/index", "@hmziqrs/brand-astro/index.ts"]) {
      const found = added({ "page.ts": `import { Tag, type TocItem } from "${spec}";\nexport { Tag };\n` });
      expect(found).toContain("src/components/tag.astro");
      expect(found).not.toContain("src/index.ts");
      expect(found).not.toContain("src/components/rings.astro");
    }
  });

  it("falls back to the whole barrel for a namespace import or a star re-export", () => {
    for (const text of [
      'import * as Kit from "@hmziqrs/brand-astro";\nexport { Kit };\n',
      'export * from "#brand/index.ts";\n',
    ]) {
      const found = added({ "kit.ts": text });
      expect(found).toContain("src/index.ts");
      expect(found).toContain("src/components/rings.astro");
      expect(found).toContain("src/blocks/site/cv-page.astro");
    }
  });
});

describe("imports in comments", () => {
  it("adds nothing for imports in line, block and HTML comments", () => {
    const found = added({
      "page.astro": [
        "---",
        '// import Rings from "#brand/components/rings.astro";',
        '/* import DotField from "#brand/components/dot-field.astro"; */',
        "---",
        '<!-- <script>import "#brand/components/heat-field.astro";</script> -->',
        "<p>x</p>",
      ].join("\n"),
      "util.ts": '/**\n * import Book from "#brand/components/book.astro";\n */\nexport const x = 1;\n',
    });
    expect(found).toEqual([]);
  });

  it("keeps imports next to strings that contain //", () => {
    expect(
      specifiersOf(
        '@import url("https://fonts.example.com/css?family=A");\n/* @import "./gone.css"; */\n@import "./kept.css";\n',
        ".css",
      ),
    ).toEqual(["https://fonts.example.com/css?family=A", "./kept.css"]);
    const found = added({
      "page.ts":
        'const url = "https://example.com//x"; import Rings from "#brand/components/rings.astro"; // import Book from "#brand/components/book.astro";\nexport { Rings, url };\n',
    });
    expect(found).toContain("src/components/rings.astro");
    expect(found).not.toContain("src/components/book.astro");
  });
});

describe("type-only imports", () => {
  it("adds nothing for import type and export type", () => {
    const found = added({
      "types.ts": [
        'import type { PostListProps } from "@hmziqrs/brand-core/props";',
        'import type Rings from "#brand/components/rings.astro";',
        'export type { CvData } from "@hmziqrs/brand-core/cv-page";',
        'export type * from "@hmziqrs/brand-core/docs-reference";',
        "export type Props = PostListProps & { rings: typeof Rings };",
      ].join("\n"),
    });
    expect(found).toEqual([]);
  });

  it("still follows a statement that mixes types and values", () => {
    const found = added({
      "page.ts":
        'import Rings, { type Props } from "#brand/components/rings.astro";\nimport { type CvData, cvYears } from "@hmziqrs/brand-core/cv-page";\nexport type P = Props & CvData;\nexport { Rings, cvYears };\n',
    });
    expect(found).toContain("src/components/rings.astro");
    expect(
      traceSite({
        "page.ts":
          'import { type CvData, cvYears } from "@hmziqrs/brand-core/cv-page";\nexport { cvYears };\nexport type C = CvData;\n',
      }).some((file) => file.endsWith(join("src", "cv-page.ts"))),
    ).toBe(true);
  });
});
