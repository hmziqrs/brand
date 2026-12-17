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
  dir = mkdtempSync(join(tmpdir(), "brand-check-primitive-copy-"));
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("primitive-copy", () => {
  test("reports the Rail signature in one svelte class attribute", async () => {
    const file = write(
      "svelte/src/nav.svelte",
      '<nav>\n  <a class="flex ps-4 border-s border-transparent aria-[current]:border-primary">x</a>\n</nav>',
    );
    const found = await primitive("svelte/src");
    expect(found.map((f) => [f.rule, f.file, f.line])).toEqual([["primitive-copy", file, 2]]);
    expect(found[0]?.message).toBe("This is the Rail item. Compose `Rail` (`hmziq-brand show Rail`).");
  });

  test("does not report the tokens split across two elements", async () => {
    write(
      "split/src/nav.svelte",
      '<a class="ps-4 border-s">x</a>\n<a class="border-transparent aria-[current]:border-primary">y</a>',
    );
    expect(await primitive("split/src")).toEqual([]);
  });

  test("exempts the Rail family's own recipes.ts", async () => {
    const constant = 'export const railItem = "border-s border-transparent aria-[current]:border-primary";';
    write("exempt/packages/brand-core/src/recipes.ts", constant);
    const copy = write("exempt/app/src/recipes.ts", constant);
    const found = await checkSource([join(dir, "exempt")], { rules: ["primitive-copy"] });
    expect(found.map((f) => f.file)).toEqual([copy]);
  });

  test("reports an astro copy inside cn()", async () => {
    const file = write(
      "astro/src/item.astro",
      '---\nimport { cn } from "@hmziqrs/brand-astro";\nconst { active } = Astro.props;\n---\n<a class={cn("ps-4 border-s border-transparent aria-[current]:border-primary", active && "x")}><slot /></a>',
    );
    const found = await primitive("astro/src");
    expect(found.map((f) => [f.file, f.line])).toEqual([[file, 5]]);
  });

  test("does not join the strings of one cn() call across its arguments", async () => {
    write(
      "split-cn/src/item.astro",
      '---\nconst { active } = Astro.props;\n---\n<a class={cn("ps-4 border-s", active && "border-transparent aria-[current]:border-primary")}><slot /></a>',
    );
    expect(await primitive("split-cn/src")).toEqual([]);
  });

  test("does not join the branches of one ternary class expression", async () => {
    write(
      "split-ternary/src/item.svelte",
      '<a class={active ? "border-s" : "border-transparent aria-[current]:border-primary"}>x</a>',
    );
    expect(await primitive("split-ternary/src")).toEqual([]);
  });

  test("reports a string constant that carries the signature", async () => {
    const file = write(
      "const/src/item.ts",
      'export const item = "border-s border-transparent aria-[current]:border-primary";',
    );
    expect((await primitive("const/src")).map((f) => f.file)).toEqual([file]);
  });
});
