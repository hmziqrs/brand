import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkSource } from "../index.ts";

let dir = "";
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "brand-hero-"));
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

async function check(name: string, text: string) {
  const file = join(dir, name);
  writeFileSync(file, text);
  return (await checkSource([file], { rules: ["hero-border"] })).map((finding) => finding.line);
}

describe("hero-border", () => {
  test.each([
    ["Plain.astro", '<HeroShell class="border-b border-border py-24">x</HeroShell>', [1]],
    ["Lines.svelte", '<HeroShell\n  scrim={false}\n  class="py-24 md:border-b-2" />', [3]],
    ["Call.astro", '<HeroShell class={cn("py-24", ruled && "border-y")} />', [1]],
    ["All.svelte", '<HeroShell class="border" />', [1]],
  ])("reports %s", async (name, text, lines) => {
    expect(await check(name, text)).toEqual(lines);
  });

  test.each([
    ["Clean.astro", '<HeroShell class="py-24 border-border" />'],
    ["Zero.astro", '<HeroShell class="border-b-0 border-t" />'],
    ["Other.astro", '<Section class="border-b" />'],
    ["Child.svelte", '<HeroShell><div class="border-b">x</div></HeroShell>'],
    ["Text.svelte", '<HeroShell aria-label="border" />'],
    ["Comment.astro", '{/* <HeroShell class="border-b" /> */}'],
  ])("accepts %s", async (name, text) => {
    expect(await check(name, text)).toEqual([]);
  });
});
