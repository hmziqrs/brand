import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkSource } from "../index.ts";

let dir = "";
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "brand-lede-"));
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

async function check(name: string, text: string) {
  const file = join(dir, name);
  writeFileSync(file, text);
  return (await checkSource([file], { rules: ["section-lede-prop"] })).map((finding) => finding.line);
}

describe("section-lede-prop", () => {
  test.each([
    ["Prop.astro", '<Section title="Why"\n  lede="Because">x</Section>', [2]],
    ["Head.svelte", '<SectionHead title="Why" lede={text} />', [1]],
    ["Short.svelte", "<Section title='Why' {lede} />", [1]],
  ])("reports %s", async (name, text, lines) => {
    expect(await check(name, text)).toEqual(lines);
  });

  test.each([
    ["Plain.astro", '<Section title="Why">Because</Section>'],
    ["Title.astro", '<SectionHead as="h1" title="Why" lede="Because" />'],
    ["Intro.astro", '<PageIntro title="Why" lede="Because" />'],
    ["Local.svelte", "<script>import Section from './section.svelte';</script><Section lede='x' />"],
    ["Comment.astro", '{/* <Section lede="x" /> */}'],
  ])("accepts %s", async (name, text) => {
    expect(await check(name, text)).toEqual([]);
  });
});
