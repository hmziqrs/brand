import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkSource } from "../index.ts";

let dir = "";
const write = (path: string, text: string) => {
  const file = join(dir, path);
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, text);
  return file;
};
const primitive = (path: string) => checkSource([join(dir, path)], { rules: ["primitive-copy"] });

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "brand-check-badge-import-"));
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("primitive-copy: Badge stays inside ui/", () => {
  test("reports a Badge import from ui/badge outside ui/", async () => {
    const file = write("app/pages/index.astro", '---\nimport Badge from "$lib/components/ui/badge/index.js";\n---\n');
    const found = await primitive("app/pages");
    expect(found.map((f) => [f.rule, f.file, f.line])).toEqual([["primitive-copy", file, 2]]);
    expect(found[0]?.message).toBe("Badge stays inside ui/. Compose `Tag` (`hmziq-brand show Tag`).");
  });

  test("reports a Badge import from starwind/badge outside ui/", async () => {
    const file = write("site/src/token.svelte", "<script>\n  import { Badge } from '../starwind/badge';\n</script>");
    const found = await primitive("site/src");
    expect(found.map((f) => [f.file, f.line])).toEqual([[file, 2]]);
  });

  test("allows Badge imports inside ui/ and starwind/", async () => {
    write("kit/src/lib/ui/badge/badge.svelte", 'import { Badge } from "./index.js";');
    write("kit/src/lib/starwind/badge/index.ts", 'export { default as Badge } from "./badge.svelte";');
    write("kit/src/lib/ui/table.svelte", 'import Badge from "./badge/index.js";');
    expect(await primitive("kit/src")).toEqual([]);
  });

  test("ignores a Tag import, which is the replacement", async () => {
    write("app/src/row.astro", '---\nimport Tag from "#brand/components/tag.astro";\n---\n');
    expect(await primitive("app/src")).toEqual([]);
  });
});
