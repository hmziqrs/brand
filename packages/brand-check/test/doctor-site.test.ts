import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildDirOf,
  darkTokens,
  faviconHash,
  siteChecks,
  templateFaviconHashes,
  type CheckResult,
} from "../src/cli/doctor-site.ts";
import { checkLatest, isBehind } from "../src/cli/latest.ts";

const repo = fileURLToPath(new URL("../../..", import.meta.url));
let root = "";
let counter = 0;

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "brand-doctor-site-"));
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

function project(files: Record<string, string>): string {
  counter++;
  const dir = join(root, `case-${counter}`);
  mkdirSync(join(dir, "node_modules/@hmziqrs"), { recursive: true });
  symlinkSync(join(repo, "packages/brand-core"), join(dir, "node_modules/@hmziqrs/brand-core"));
  writeFileSync(join(dir, "package.json"), '{"type":"module"}');
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  return dir;
}

async function check(id: string, files: Record<string, string>): Promise<CheckResult | undefined> {
  return (await siteChecks(project(files), null)).find((result) => result.id === id);
}

const site = (fields: object) => ({ "src/site.ts": `export default ${JSON.stringify(fields)};` });
const family = { sites: [{ id: "oxlabs", material: "kitchen" }] };

describe("site", () => {
  test("fails a roster site without the preset", async () => {
    const result = await check("site", site({ id: "gpui-starter", maker: "by freeoxide" }));
    expect(result?.status).toBe("fail");
    expect(result?.fix).toContain("presets/hmziq");
  });

  test.each([undefined, "by someone"])("fails a roster site whose maker is %p", async (maker) => {
    const result = await check("site", site({ id: "gpui-starter", maker, family }));
    expect(result?.status).toBe("fail");
    expect(result?.detail).toContain("maker is");
  });

  test("passes the roster's own maker, and a site outside the roster", async () => {
    const { hmziqSites } = await import("@hmziqrs/brand-core/presets/hmziq");
    const entry = hmziqSites.find((candidate) => candidate.id === "gpui-starter");
    expect(entry?.maker).toBeDefined();
    expect((await check("site", site({ id: "gpui-starter", maker: entry?.maker, family })))?.status).toBe("ok");
    expect((await check("site", site({ id: "elsewhere" })))?.status).toBe("ok");
  });
});

describe("textures", () => {
  const icons = { sites: [{ id: "a", symbol: "Aa", material: "kitchen" }] };
  const page = (body: string) => ({ "dist/index.html": `<html><body>${body}</body></html>` });
  const mark = '<span data-slot="mark">Aa</span>';

  test("fails when the build uses a material and brand-textures is missing", async () => {
    const result = await check("textures", { ...site({ id: "x", family: icons }), ...page(mark) });
    expect(result?.status).toBe("fail");
    expect(result?.detail).toContain("Aa");
    expect((await check("textures", page('<div data-slot="shader-material"></div>')))?.status).toBe("fail");
  });

  test("passes once installed", async () => {
    const installed = {
      "node_modules/@hmziqrs/brand-textures/package.json": '{"name":"@hmziqrs/brand-textures","version":"1.0.0"}',
    };
    const files = { ...site({ id: "x", family: icons }), ...page(mark), ...installed };
    expect((await check("textures", files))?.status).toBe("ok");
  });

  test("is not needed when no rendered mark has a material", async () => {
    const plain = '<span data-slot="mark">Zz</span>';
    expect(await check("textures", { ...site({ id: "x", family: icons }), ...page(plain) })).toBeUndefined();
  });
});

describe("favicon", () => {
  const template = readFileSync(join(repo, "boilerplates/astro-app/icons/favicon.svg"), "utf8");
  const flat = { "public/favicon.svg": '<svg><rect fill="#111"/></svg>' };
  const textured = { "public/favicon.svg": '<svg><image href="data:image/webp;base64,AA"/></svg>' };
  const entry = (material: string | null) =>
    site({ id: "a", family: { sites: [{ id: "a", symbol: "Aa", material }] } });

  test("fails the starter's own icon", async () => {
    expect(templateFaviconHashes).toContain(faviconHash(template));
    expect((await check("favicon", { "public/favicon.svg": template }))?.detail).toContain("template");
  });

  test("wants a texture when the site has a material", async () => {
    expect((await check("favicon", { ...entry("kitchen"), ...flat }))?.detail).toContain(
      "flat; its material is kitchen",
    );
    expect((await check("favicon", { ...entry("kitchen"), ...textured }))?.status).toBe("ok");
  });

  test("wants a plain icon when the site's entry has no material", async () => {
    expect((await check("favicon", { ...entry(null), ...textured }))?.detail).toContain("keeps a plain icon");
    expect((await check("favicon", { ...entry(null), ...flat }))?.status).toBe("ok");
  });

  test("accepts either when the site is unknown", async () => {
    expect((await check("favicon", flat))?.status).toBe("ok");
    expect((await check("favicon", textured))?.status).toBe("ok");
  });
});

describe("manifest", () => {
  const files = (name: string) => ({
    ...site({ id: "x", name: "Site X" }),
    "public/site.webmanifest": JSON.stringify({ name }),
  });

  test("fails another name and passes the site's name", async () => {
    expect((await check("manifest", files("Template")))?.detail).toContain('"Template"; the site is "Site X"');
    expect((await check("manifest", files("Site X")))?.status).toBe("ok");
  });
});

describe("sitemap", () => {
  test("finds prerendered files that adapter-node writes next to build/client", async () => {
    const result = await check("sitemap", {
      "build/client/index.html": "",
      "build/prerendered/sitemap-index.xml": "",
      "build/prerendered/sitemap-0.xml": "",
      "build/prerendered/robots.txt": "Sitemap: https://a.test/sitemap-index.xml\n",
    });
    expect(result?.status).toBe("ok");
  });

  const maps = { "dist/index.html": "", "dist/sitemap-index.xml": "", "dist/sitemap-0.xml": "" };

  test("fails a missing file and a robots.txt that does not name the index", async () => {
    const none = await check("sitemap", { "dist/index.html": "" });
    expect(none?.detail).toBe(
      "the build has no sitemap-index.xml or sitemap-0.xml; robots.txt does not name sitemap-index.xml",
    );
    const robots = await check("sitemap", { ...maps, "dist/robots.txt": "User-agent: *\n" });
    expect(robots?.detail).toBe("robots.txt does not name sitemap-index.xml");
  });

  test("passes when robots.txt names the index", async () => {
    const result = await check("sitemap", {
      ...maps,
      "dist/robots.txt": "Sitemap: https://a.test/sitemap-index.xml\n",
    });
    expect(result?.status).toBe("ok");
  });
});

describe("a server build", () => {
  const files = {
    "dist/server/entry.mjs": "",
    "dist/client/index.html": "",
    "dist/client/sitemap-index.xml": "",
    "dist/client/sitemap-0.xml": "",
    "dist/client/robots.txt": "Sitemap: https://a.test/sitemap-index.xml\n",
  };

  test("is read from dist/client, also when the config says dist", async () => {
    const dir = project(files);
    const config = { scopes: [{ paths: ["src"], html: "dist" }] };
    const loaded = { path: join(dir, "brand.config.json"), dir, config };
    expect(buildDirOf(dir, null)).toBe(join(dir, "dist/client"));
    expect(buildDirOf(dir, loaded)).toBe(join(dir, "dist/client"));
    expect((await check("sitemap", files))?.status).toBe("ok");
  });

  test("is not mistaken for a static site with a /client/ page", () => {
    const dir = project({ "dist/index.html": "", "dist/client/index.html": "" });
    expect(buildDirOf(dir, null)).toBe(join(dir, "dist"));
  });
});

test("a server build without a home page does not crash", async () => {
  const result = await check("sitemap", { "dist/client/docs/index.html": "<html><body></body></html>" });
  expect(result?.status).toBe("fail");
});

describe("dark-card", () => {
  const css = (card: string) => ({
    "dist/index.html": "",
    "dist/app.css": `:root{--card:#fff;--background:#fff}.dark{--background:#0a0a0a;--card:${card}}`,
  });

  test("fails a gray card and passes a card on the background", async () => {
    expect((await check("dark-card", css("#222")))?.status).toBe("fail");
    expect((await check("dark-card", css("var(--background)")))?.status).toBe("ok");
  });

  test("a self-referencing token does not hang", () => {
    expect(darkTokens(".dark{--a:var(--b);--b:var(--a)}").size).toBe(2);
  });
});

describe("a build older than its inputs", () => {
  const gray = {
    "dist/index.html": "",
    "dist/app.css": ":root{--card:#fff;--background:#fff}.dark{--background:#0a0a0a;--card:#222}",
  };
  const builtAt = (dir: string, seconds: number) => utimesSync(join(dir, "dist/index.html"), seconds, seconds);
  const darkCard = async (dir: string) => (await siteChecks(dir, null)).find(({ id }) => id === "dark-card");
  const nextYear = Date.now() / 1000 + 365 * 24 * 60 * 60;

  test("is told to rebuild when a source is newer", async () => {
    const dir = project({ ...gray, "src/styles/global.css": "" });
    builtAt(dir, nextYear);
    utimesSync(join(dir, "src/styles/global.css"), nextYear + 1, nextYear + 1);
    const result = await darkCard(dir);
    expect(result?.status).toBe("fail");
    expect(result?.detail).toBe("dist is older than src/styles/global.css");
    expect(result?.fix).toContain("rebuild first");
  });

  test("is told to rebuild when the kit was installed later", async () => {
    const dir = project(gray);
    builtAt(dir, 1);
    expect((await darkCard(dir))?.detail).toBe("dist is older than the installed @hmziqrs/brand-core");
  });

  test("reports the real failure once rebuilt, also when only generated messages are newer", async () => {
    const dir = project({ ...gray, "src/paraglide/messages.js": "" });
    builtAt(dir, nextYear);
    utimesSync(join(dir, "src/paraglide/messages.js"), nextYear + 1, nextYear + 1);
    expect((await darkCard(dir))?.detail).toContain("cards show as gray boxes");
  });

  test("still reports a wrong icon in the public folder", async () => {
    const template = readFileSync(join(repo, "boilerplates/astro-app/icons/favicon.svg"), "utf8");
    const dir = project({ ...gray, "dist/favicon.svg": template, "public/favicon.svg": template });
    builtAt(dir, 1);
    const favicon = (await siteChecks(dir, null)).find(({ id }) => id === "favicon");
    expect(favicon?.detail).toBe("public/favicon.svg is still the starter template's icon");
  });
});

test("the core profile skips the site checks", async () => {
  const dir = project({ "dist/index.html": "" });
  const config = { scopes: [{ paths: ["src"], profile: "core" as const }] };
  expect(await siteChecks(dir, { path: join(dir, "brand.config.json"), dir, config })).toEqual([]);
});

describe("latest", () => {
  const installed = new Map([["@hmziqrs/brand-core", "0.3.3"]]);

  async function withRegistry(url: string, run: () => Promise<void>): Promise<void> {
    const before = process.env.npm_config_registry;
    process.env.npm_config_registry = url;
    try {
      await run();
    } finally {
      if (before === undefined) delete process.env.npm_config_registry;
      else process.env.npm_config_registry = before;
    }
  }

  test("warns when a package is behind and passes when it is current", async () => {
    let version = "0.4.0";
    const server = Bun.serve({ port: 0, fetch: () => Response.json({ version }) });
    await withRegistry(server.url.href, async () => {
      expect((await checkLatest(installed))?.detail).toBe("@hmziqrs/brand-core@0.3.3 behind 0.4.0");
      version = "0.3.3";
      expect((await checkLatest(installed))?.status).toBe("ok");
    });
    await server.stop(true);
  });

  test("only warns when the registry cannot be reached", async () => {
    await withRegistry("http://127.0.0.1:1", async () => {
      const result = await checkLatest(installed);
      expect(result?.status).toBe("warn");
      expect(result?.detail).toContain("could not ask npm");
    });
  });

  test("compares versions by number", () => {
    expect(isBehind("0.3.9", "0.3.10")).toBe(true);
    expect(isBehind("0.4.0", "0.3.10")).toBe(false);
  });
});
