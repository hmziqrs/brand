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
const grey = (path: string) => checkSource([join(dir, path)], { rules: ["grey-surface"] });

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "brand-check-grey-"));
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("grey-surface", () => {
  test("reports a rounded neutral padded div outside ui/", async () => {
    const file = write("grey/app/Box.svelte", '<div class="rounded-xl bg-muted p-4">x</div>');
    const found = await grey("grey/app");
    expect(found.map((f) => [f.rule, f.file, f.line])).toEqual([["grey-surface", file, 1]]);
  });

  test("reports the fill inside cn() and the foreground alpha", async () => {
    const file = write(
      "grey-cn/app/Tile.astro",
      '---\nconst { on } = Astro.props;\n---\n<section class={cn("rounded-2xl bg-foreground/5 p-6", on && "x")}>x</section>',
    );
    expect((await grey("grey-cn/app")).map((f) => [f.file, f.line])).toEqual([[file, 4]]);
  });

  test("ignores ui/, Card, Glass and OutlineCard elements", async () => {
    write("grey-ok/ui/surface/surface.svelte", '<div class="rounded-xl bg-muted p-4"></div>');
    write(
      "grey-ok/app/Cards.svelte",
      '<Card class="rounded-xl bg-muted p-4">a</Card>\n<Glass class="rounded-xl bg-secondary p-4">b</Glass>\n<OutlineCard class="rounded-xl bg-muted p-4">c</OutlineCard>',
    );
    expect(await grey("grey-ok")).toEqual([]);
  });

  test("ignores a fill behind a state, variant or group prefix", async () => {
    write(
      "grey-state/app/Menu.svelte",
      '<div class="rounded-md p-2 hover:bg-muted"></div>\n<div class="rounded-md p-2 focus-visible:bg-secondary"></div>\n<div class="rounded-md p-2 data-[state=open]:bg-muted"></div>\n<div class="rounded-md p-2 aria-selected:bg-muted"></div>\n<div class="rounded-md p-2 group-hover:bg-foreground/5"></div>\n<div class="rounded-md p-2 peer-checked:bg-muted"></div>',
    );
    expect(await grey("grey-state")).toEqual([]);
  });

  test("counts an unprefixed fill with an opacity suffix", async () => {
    const file = write("grey-opacity/app/Well.svelte", '<div class="rounded-xl bg-muted/30 p-4">x</div>');
    expect((await grey("grey-opacity")).map((f) => [f.file, f.line])).toEqual([[file, 1]]);
  });

  test("ignores a fill without a rounded corner or without padding", async () => {
    write(
      "grey-partial/app/A.svelte",
      '<div class="rounded-xl bg-muted">a</div>\n<div class="bg-muted p-4">b</div>\n<div class="rounded-none bg-muted p-4">c</div>',
    );
    expect(await grey("grey-partial")).toEqual([]);
  });
});
