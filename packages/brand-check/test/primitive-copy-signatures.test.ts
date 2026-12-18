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
const copies = (path: string) => checkSource([join(dir, path)], { rules: ["primitive-copy"] });

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "brand-check-tab-strip-"));
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("primitive-copy: tab-strip and chip signatures", () => {
  test("reports a copied line tab outside the TabStrip family", async () => {
    const file = write("line/app/tabs.svelte", '<a class="-mb-px border-b-2 border-primary">x</a>');
    const found = await copies("line/app");
    expect(found.map((f) => [f.file, f.line])).toEqual([[file, 1]]);
    expect(found[0]?.message).toBe("This is the TabStrip line tab. Compose `TabStrip` (`hmziq-brand show TabStrip`).");
  });

  test("reports the aria-selected variant of the line tab", async () => {
    const file = write(
      "line-aria/app/tabs.astro",
      '<a class="-mb-px border-b-2 aria-[selected=true]:border-primary">x</a>',
    );
    expect((await copies("line-aria/app")).map((f) => f.file)).toEqual([file]);
  });

  test("exempts the TabStrip family own files", async () => {
    write(
      "own/packages/brand-svelte/src/lib/components/tab-strip.svelte",
      '<a class="-mb-px border-b-2 border-primary">x</a>',
    );
    expect(await copies("own")).toEqual([]);
  });

  test("reports a copied chip pill outside the Chip family", async () => {
    const file = write(
      "chip/app/chip.svelte",
      '<button class="rounded-full border aria-pressed:border-foreground">x</button>',
    );
    expect((await copies("chip/app")).map((f) => f.file)).toEqual([file]);
  });
});
