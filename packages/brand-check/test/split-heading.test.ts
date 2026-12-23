import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkSource } from "../index.ts";

let root = "";
let counter = 0;
beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "brand-split-"));
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

async function linesOf(source: string, extension = "astro"): Promise<(number | undefined)[]> {
  counter++;
  const file = join(root, `case-${counter}.${extension}`);
  writeFileSync(file, source);
  return (await checkSource([file], { rules: ["split-heading"], cwd: root })).map((finding) => finding.line);
}

const grid = (left: string, right: string, columns = "md:grid-cols-2") =>
  `<div class="grid gap-8 ${columns}">\n<div>${left}</div>\n<div>${right}</div>\n</div>`;

describe("split-heading", () => {
  test.each([
    ["text", grid("<h2>Why</h2>", "<p>Because.</p>")],
    ["a list", grid("<h2>Why</h2>", "<ul><li>One</li></ul>")],
    ["cards", grid("<h2>Why</h2>", "<Card><CardTitle>One</CardTitle></Card>")],
    ["uneven columns", grid("<h2>Why</h2>", "<p>Because.</p>", "lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]")],
    ["twelve columns", grid("<h2>Why</h2>", "<p>Because.</p>", "lg:grid-cols-12")],
    ["a kit heading", grid('<SectionHead title="Why" />', "<Questions><Question>Q</Question></Questions>")],
    ["a class expression", '<div class={cn("grid md:grid-cols-2", a > b && "x")}><h2>Why</h2><p>Because.</p></div>'],
  ])("reports a heading beside %s", async (_, source) => {
    expect(await linesOf(source)).toEqual([1]);
  });

  test("reads the line past the frontmatter, and reads Svelte", async () => {
    expect(await linesOf(`---\nconst a = 1;\n---\n${grid("<h2>Why</h2>", "<p>Because.</p>")}`)).toEqual([4]);
    expect(await linesOf(grid("<h2>Why</h2>", "{#each items as item}<p>{item}</p>{/each}"), "svelte")).toEqual([1]);
  });

  test.each([
    ["a picture", grid("<h2>Why</h2>", '<img src="a.png" alt="A" />')],
    ["a product window", grid("<h2>Why</h2>", "<ProductWindow />")],
    ["an unknown component", grid("<h2>Why</h2>", "<ModulePicker />")],
    ["a slot", grid("<h2>Why</h2>", "<p>Text</p><slot />")],
    ["another heading of the same level", grid("<h2>One</h2><p>A</p>", "<h2>Two</h2><p>B</p>")],
    ["a button", grid("<h2>Why</h2>", '<Button href="/x">Go</Button>')],
  ])("accepts a heading beside %s", async (_, source) => {
    expect(await linesOf(source)).toEqual([]);
  });

  test.each(["Card", "nav", "aside", "footer", "HeroShell"])("accepts one inside %s", async (name) => {
    expect(await linesOf(`<${name}>${grid("<h2>Why</h2>", "<p>Because.</p>")}</${name}>`)).toEqual([]);
  });

  test("accepts a stacked heading and a grid of cards", async () => {
    const cards = grid("<h3>One</h3><p>A</p>", "<h3>Two</h3><p>B</p>");
    expect(await linesOf(`<section><h2>Why</h2><p>Because.</p>${cards}</section>`)).toEqual([]);
  });
});
