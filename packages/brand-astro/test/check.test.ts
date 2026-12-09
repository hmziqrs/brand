import { afterAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { checkBuiltHtml, siteCheckConfig } from "../integration/check.ts";
import type { AstroIntegrationLogger } from "astro";

const root = mkdtempSync(join(tmpdir(), "brand-astro-check-"));
const page = (title: string) => `<!doctype html><html><body><main><p>Above</p><h1>${title}</h1></main></body></html>`;

mkdirSync(join(root, "dist/lab"), { recursive: true });
writeFileSync(join(root, "dist/index.html"), page("Home"));
writeFileSync(join(root, "dist/lab/index.html"), page("Lab"));

const logger = () => {
  const warnings: string[] = [];
  const log = { info: () => {}, warn: (message: string) => warnings.push(message) } as unknown as AstroIntegrationLogger;
  return { log, warnings };
};
const site = (check: Record<string, unknown>) => writeFileSync(join(root, "package.json"), JSON.stringify({ name: "site", brand: { check } }));
const dir = pathToFileURL(`${join(root, "dist")}/`);

afterAll(() => rmSync(root, { recursive: true, force: true }));

describe("checkBuiltHtml", () => {
  test("reads exempt and warn from the site's package.json", () => {
    site({ exempt: ["dist/lab/**"], warn: ["above-h1"], other: 1 });
    expect(siteCheckConfig(root)).toEqual({ exempt: ["dist/lab/**"], warn: ["above-h1"] });
  });

  test("skips pages the site exempts", async () => {
    site({ exempt: ["dist/lab/**"] });
    const { log, warnings } = logger();
    await checkBuiltHtml({ dir, root, level: "warn", logger: log });
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain("index.html");
    expect(warnings[0]).not.toContain("lab/index.html");
  });

  test("fails the build at level error, unless the site downgrades the rule", async () => {
    site({ exempt: ["dist/lab/**"] });
    await expect(checkBuiltHtml({ dir, root, level: "error", logger: logger().log })).rejects.toThrow("above-h1");
    site({ exempt: ["dist/lab/**"], warn: ["above-h1"] });
    const { log, warnings } = logger();
    await checkBuiltHtml({ dir, root, level: "error", logger: log });
    expect(warnings).toHaveLength(1);
  });
});
