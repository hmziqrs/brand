import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadSite } from "../integration/load-site.ts";
import { coreSrc } from "../integration/paths.ts";
import type { AstroIntegrationLogger } from "astro";

let dir = "";

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "brand-astro-load-site-"));
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

type Messages = { info: string[]; warn: string[] };

const fake = (): { logger: AstroIntegrationLogger; messages: Messages } => {
  const messages: Messages = { info: [], warn: [] };
  const logger = {
    info: (message: string) => {
      messages.info.push(message);
    },
    warn: (message: string) => {
      messages.warn.push(message);
    },
  } as unknown as AstroIntegrationLogger;
  return { logger, messages };
};

const siteModule = (root: string, body: string) => {
  mkdirSync(root, { recursive: true });
  writeFileSync(
    join(root, "site.ts"),
    `import { defineSite } from ${JSON.stringify(join(coreSrc, "site.ts"))};\n${body}\n`,
  );
};

describe("loadSite", () => {
  test("evaluates the site module in the build's mode with the env files from envDir", async () => {
    const root = join(dir, "app");
    const envDir = join(dir, "env");
    mkdirSync(envDir, { recursive: true });
    writeFileSync(join(envDir, ".env"), "PUBLIC_SITE_HOST=from-env.example\n");
    writeFileSync(join(envDir, ".env.production"), "PUBLIC_SITE_PATH=production-only\n");
    siteModule(
      root,
      "export default defineSite({ id: import.meta.env.MODE, url: `https://${import.meta.env.PUBLIC_SITE_HOST}/${import.meta.env.PUBLIC_SITE_PATH}` });",
    );
    const { logger, messages } = fake();
    const loaded = await loadSite({ site: "./site.ts", root, logger, mode: "production", envDir: "../env" });
    expect(messages.warn).toEqual([]);
    expect(loaded.site?.id).toBe("production");
    expect(loaded.site?.url).toBe("https://from-env.example/production-only");
  });

  test("reads env files from the root when no envDir is set", async () => {
    const root = join(dir, "rooted");
    siteModule(
      root,
      "export default defineSite({ id: import.meta.env.MODE, url: `https://${import.meta.env.PUBLIC_SITE_HOST}` });",
    );
    writeFileSync(join(root, ".env"), "PUBLIC_SITE_HOST=root.example\n");
    const loaded = await loadSite({ site: "./site.ts", root, logger: fake().logger, mode: "development" });
    expect(loaded.site?.id).toBe("development");
    expect(loaded.site?.url).toBe("https://root.example");
  });

  test("warns when the site module throws and carries on without it", async () => {
    const root = join(dir, "broken");
    siteModule(
      root,
      'throw new Error("site exploded");\nexport default defineSite({ id: "x", url: "https://x.example" });',
    );
    const { logger, messages } = fake();
    const loaded = await loadSite({ site: "./site.ts", root, logger, mode: "production" });
    expect(loaded.site).toBeNull();
    expect(messages.info).toEqual([]);
    expect(messages.warn).toHaveLength(1);
    expect(messages.warn[0]).toContain("site exploded");
  });
});
