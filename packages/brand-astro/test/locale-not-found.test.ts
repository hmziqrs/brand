import { afterAll, describe, expect, it } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { HookParameters } from "astro";
import { projectLocales } from "../integration/i18n.ts";
import brand from "../integration/index.ts";

const root = mkdtempSync(join(tmpdir(), "brand-404-"));
afterAll(() => rmSync(root, { recursive: true, force: true }));

const put = (file: string, text: string) => {
  mkdirSync(join(root, file, ".."), { recursive: true });
  writeFileSync(join(root, file), text);
};
const read = (file: string) => readFileSync(join(root, file), "utf8");

put("project.inlang/settings.json", JSON.stringify({ baseLocale: "en", locales: ["en", "ar", "zh"] }));
put("dist/404.html", "en");
put("dist/ar/404/index.html", "ar");
put("dist/zh/404/index.html", "folder");
put("dist/zh/404.html", "kept");
put("dist/fr/404/index.html", "not a locale");

describe("localized 404 pages", () => {
  it("reads the project's locales unless localization is off", () => {
    expect(projectLocales("auto", root)).toEqual({ locales: ["en", "ar", "zh"], baseLocale: "en" });
    expect(projectLocales(false, root)).toBeUndefined();
  });

  it("moves <locale>/404/index.html to <locale>/404.html for the configured locales only", async () => {
    const hook = brand({ check: false, i18n: { project: join(root, "project.inlang") } }).hooks["astro:build:done"];
    const logger = { info() {}, warn() {}, error() {}, debug() {} };
    await hook?.({
      dir: pathToFileURL(join(root, "dist/")),
      pages: [],
      logger,
    } as unknown as HookParameters<"astro:build:done">);

    expect(read("dist/ar/404.html")).toBe("ar");
    expect(existsSync(join(root, "dist/ar/404"))).toBe(false);
    expect(read("dist/zh/404.html")).toBe("kept");
    expect(read("dist/zh/404/index.html")).toBe("folder");
    expect(existsSync(join(root, "dist/fr/404.html"))).toBe(false);
    expect(read("dist/404.html")).toBe("en");
  });
});
