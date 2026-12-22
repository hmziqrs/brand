import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkHtml, type HtmlRule } from "../index.ts";
import {
  directTextMessage,
  materialCountMessage,
  nestedGlassMessage,
  ownMaterialMessage,
  plainGlassMessage,
  surfaceCountMessage,
  textOnlyMessage,
} from "../src/rules/material.ts";

let root = "";
let counter = 0;
beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "brand-material-"));
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

async function messages(rule: HtmlRule, main: string, siteMaterial?: string): Promise<string[]> {
  counter++;
  const dir = join(root, `case-${counter}`);
  mkdirSync(dir);
  writeFileSync(join(dir, "index.html"), `<html><body><main>${main}</main></body></html>`);
  const found = await checkHtml(dir, { rules: [rule], ...(siteMaterial === undefined ? {} : { siteMaterial }) });
  return found.map((finding) => finding.message);
}

const material = (preset = "copper-sweep") =>
  `<div class="absolute inset-0"><div data-slot="shader-material" data-preset="${preset}" class="absolute inset-0"><img src="m.webp" alt=""></div></div>`;
const productWindow = '<div data-slot="product-window"><div data-slot="window-chrome">App</div></div>';
const tile = (inner: string, preset?: string) => `<div class="relative">${material(preset)}${inner}</div>`;
const surfaceTile = (preset?: string) =>
  `<a data-slot="surface-tile" class="relative isolate">${material(preset)}<span data-surface-art><span class="rounded-card border">Mock</span></span><span class="rounded-card-inner bg-background">Title and body</span></a>`;
const hero = (preset: string) =>
  `<section data-slot="hero-shell" class="relative">${material(preset)}<h1>Title</h1></section>`;

describe("material-use", () => {
  test("accepts the hero, a surface tile and a window on a material", async () => {
    const main = hero("copper-sweep") + surfaceTile() + tile(productWindow);
    expect(await messages("material-use", main, "copper-sweep")).toEqual([]);
  });

  test("accepts text on frosted glass over a material", async () => {
    expect(await messages("material-use", tile('<div data-slot="glass" data-glass="frost">Caption</div>'))).toEqual([]);
  });

  test("accepts a material with its caption below it", async () => {
    const figure = `<div><div class="relative">${material()}</div><p>Caption under the picture.</p></div>`;
    expect(await messages("material-use", figure)).toEqual([]);
  });

  test("reports a tile with only text on it, also on a solid plate", async () => {
    expect(await messages("material-use", tile("<p>Only words.</p>"))).toEqual([textOnlyMessage]);
    expect(await messages("material-use", tile('<p class="bg-background">Only words.</p>'))).toEqual([textOnlyMessage]);
  });

  test("reports body text beside a window on the same material", async () => {
    expect(await messages("material-use", tile(`<p>Body text.</p>${productWindow}`))).toEqual([directTextMessage]);
  });

  test("reports a fourth surface, and leaves the hero out of the count", async () => {
    const three = tile(productWindow).repeat(3);
    expect(await messages("material-use", hero("copper-sweep") + three)).toEqual([]);
    expect(await messages("material-use", three + tile(productWindow))).toEqual([surfaceCountMessage]);
  });

  test("reports a third material", async () => {
    const two = tile(productWindow, "copper-sweep") + tile(productWindow, "chalk-dunes");
    expect(await messages("material-use", two)).toEqual([]);
    expect(await messages("material-use", hero("etched-silk") + two)).toEqual([materialCountMessage]);
  });

  test("reports a page that leaves out the site's own material", async () => {
    const main = tile(productWindow, "ripple");
    expect(await messages("material-use", main, "copper-sweep")).toEqual([`${ownMaterialMessage} (copper-sweep)`]);
    expect(await messages("material-use", main)).toEqual([]);
  });

  test("ignores materials outside main, such as footer family marks", async () => {
    expect(await messages("material-use", `</main><footer>${tile("Text")}</footer><main>`)).toEqual([]);
  });
});

describe("glass-ground", () => {
  const glass = (inner = "Panel") => `<div data-slot="glass" data-glass="frost">${inner}</div>`;

  test("reports glass on the plain page and glass inside glass", async () => {
    expect(await messages("glass-ground", `<section><h2>Plans</h2>${glass()}</section>`)).toEqual([plainGlassMessage]);
    expect(await messages("glass-ground", tile(glass(glass())))).toEqual([nestedGlassMessage]);
  });

  test("does not count a picture inside the glass or in another section", async () => {
    const main = `<section><img src="a.png" alt="A"></section><section>${glass('<img src="b.png" alt="B">')}</section>`;
    expect(await messages("glass-ground", main)).toEqual([plainGlassMessage]);
  });

  test.each([
    tile(glass()),
    `<section><img src="a.png" alt="A">${glass()}</section>`,
    `<section style="background-image:url(a.png)">${glass()}</section>`,
    `<div role="dialog">${glass()}</div>`,
    `<div data-slot="docs-search">${glass()}</div>`,
    `<div data-slot="product-window">${glass()}</div>`,
  ])("accepts %s", async (main) => {
    expect(await messages("glass-ground", main)).toEqual([]);
  });

  test("is left out of a run that names no rules, because it is only a warning", async () => {
    const dir = join(root, "unnamed");
    mkdirSync(dir);
    writeFileSync(join(dir, "index.html"), `<html><body><main>${glass()}</main></body></html>`);
    expect((await checkHtml(dir)).filter((finding) => finding.rule === "glass-ground")).toEqual([]);
  });

  test("the check command prints it as a warning and exits 0", () => {
    const dir = join(root, "command");
    mkdirSync(dir);
    writeFileSync(join(dir, "index.html"), `<html><body><main>${glass()}</main></body></html>`);
    const bin = join(import.meta.dir, "../bin/brand.ts");
    const args = [bin, "check", "--html", dir, "--rules", "glass-ground"];
    const result = Bun.spawnSync([process.execPath, ...args], { cwd: root, stdout: "pipe", stderr: "pipe" });
    expect(result.stdout.toString()).toContain("0 errors, 1 warning");
    expect(result.exitCode).toBe(0);
  });
});
