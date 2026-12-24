import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "bun:test";
import site from "#src/site.ts";

const pagesDir = fileURLToPath(new URL("../src/pages", import.meta.url));
const deliberatelyUnlinked = ["/tokens/"];

const isPageFolder = (name: string) =>
  existsSync(join(pagesDir, name, "index.astro")) || existsSync(join(pagesDir, name, `[...${name}].astro`));

const topLevelPages = readdirSync(pagesDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && isPageFolder(entry.name) && entry.name !== "[locale]")
  .map((entry) => `/${entry.name}/`);

const linked = new Set(
  [...(site.nav ?? []), ...(site.footer?.columns ?? []).flatMap((column) => column.links)].map((link) => link.href),
);

describe("site links", () => {
  test("finds the top-level pages", () => {
    expect(topLevelPages).toContain("/docs/");
    expect(topLevelPages).toContain("/tokens/");
  });

  test("links every top-level page from the header or footer", () => {
    expect(topLevelPages.filter((page) => !linked.has(page) && !deliberatelyUnlinked.includes(page))).toEqual([]);
  });

  test("lists only existing, unlinked pages as deliberately unlinked", () => {
    expect(deliberatelyUnlinked.filter((page) => !topLevelPages.includes(page) || linked.has(page))).toEqual([]);
  });
});
