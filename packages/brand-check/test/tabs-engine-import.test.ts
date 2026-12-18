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
  dir = mkdtempSync(join(tmpdir(), "brand-check-tabs-engine-"));
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("primitive-copy: the Tabs engine stays behind TabStrip", () => {
  test("reports a ui/tabs import in an app file", async () => {
    const file = write("app/src/page.svelte", '<script>\n  import { Tabs } from "$lib/ui/tabs/index.js";\n</script>');
    const found = await primitive("app/src");
    expect(found.map((f) => [f.rule, f.file, f.line])).toEqual([["primitive-copy", file, 2]]);
  });

  test("allows the engine inside tab-strip.svelte and inside ui/", async () => {
    write(
      "kit/packages/brand-svelte/src/lib/components/tab-strip.svelte",
      'import { Tabs } from "../ui/tabs/index.js";',
    );
    write("kit/packages/brand-svelte/src/lib/ui/tabs/tabs.svelte", 'import X from "./x.svelte";');
    expect(await primitive("kit/packages")).toEqual([]);
  });
});
