import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "bun:test";

const root = fileURLToPath(new URL("../../..", import.meta.url));

const policies = [
  "apps/site/public/_headers",
  "boilerplates/astro-app/public/_headers",
  "boilerplates/svelte-app/static/_headers",
  "scripts/generator/new-project.ts",
].map((path) => {
  const [, policy = ""] = readFileSync(`${root}/${path}`, "utf8").match(/Content-Security-Policy: ([^"\n]+)/) ?? [];
  return { path, sources: new Map(policy.split("; ").map((rule) => [rule.split(" ")[0], rule.split(" ").slice(1)])) };
});

describe("content security policy", () => {
  test.each(policies)("lets search run its WebAssembly in $path", ({ sources }) => {
    expect(sources.get("script-src")).toContain("'wasm-unsafe-eval'");
  });

  test.each(policies)("lets a page draw the pictures it makes in $path", ({ sources }) => {
    expect(sources.get("img-src")).toContain("blob:");
  });

  test.each(policies)("lets Firebase Analytics load its Google tag and report visits in $path", ({ sources }) => {
    expect(sources.get("script-src")).toEqual(
      expect.arrayContaining(["https://www.gstatic.com", "https://www.googletagmanager.com"]),
    );
    expect(sources.get("connect-src")).toEqual(
      expect.arrayContaining([
        "https://firebase.googleapis.com",
        "https://firebaseinstallations.googleapis.com",
        "https://*.google-analytics.com",
        "https://*.analytics.google.com",
      ]),
    );
  });
});

type HeaderRule = { pattern: string; actions: { detach: boolean; name: string; value: string }[] };

function parseHeaders(text: string): HeaderRule[] {
  const rules: HeaderRule[] = [];
  let current: HeaderRule | null = null;
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd();
    if (!line || line.startsWith("#")) continue;
    if (!/^\s/.test(line)) {
      current = { pattern: line.trim(), actions: [] };
      rules.push(current);
      continue;
    }
    if (!current) continue;
    const trimmed = line.trim();
    if (trimmed.startsWith("!")) {
      current.actions.push({ detach: true, name: trimmed.slice(1).trim().toLowerCase(), value: "" });
      continue;
    }
    const colon = trimmed.indexOf(":");
    if (colon === -1) continue;
    current.actions.push({
      detach: false,
      name: trimmed.slice(0, colon).trim().toLowerCase(),
      value: trimmed.slice(colon + 1).trim(),
    });
  }
  return rules;
}

function matchPattern(pattern: string, pathname: string): boolean {
  const escaped = pattern
    .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
    .replace(/:[a-zA-Z0-9_]+/g, "[^/]+")
    .replace(/\*/g, ".*");
  return new RegExp(`^${escaped}$`).test(pathname);
}

function evaluateHeaders(rules: readonly HeaderRule[], pathname: string): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const rule of rules) {
    if (!matchPattern(rule.pattern, pathname)) continue;
    for (const action of rule.actions) {
      if (action.detach) {
        out.delete(action.name);
      } else {
        const list = out.get(action.name) ?? [];
        list.push(action.value);
        out.set(action.name, list);
      }
    }
  }
  return out;
}

const headerFiles = [
  { path: "apps/site/public/_headers", immutablePrefix: "/_astro" },
  { path: "boilerplates/astro-app/public/_headers", immutablePrefix: "/_astro" },
  { path: "boilerplates/svelte-app/static/_headers", immutablePrefix: "/_app/immutable" },
] as const;

describe("cloudflare _headers caching", () => {
  test.each(headerFiles)(
    "serves immutable hashed fonts, bundles, textures and pagefind fragments in $path",
    ({ path, immutablePrefix }) => {
      const rules = parseHeaders(readFileSync(`${root}/${path}`, "utf8"));
      for (const route of [
        `${immutablePrefix}/app.abc123.css`,
        `${immutablePrefix}/onest-latin-wght-normal.abc123.woff2`,
        "/_brand/textures/copper-sweep-960.webp",
        "/pagefind/filter/en_1b1d458.pf_filter",
        "/pagefind/fragment/en_7de497f.pf_fragment",
        "/pagefind/index/en_1234.pf_index",
        "/pagefind/pagefind.en_968dc1f429.pf_meta",
      ]) {
        const headers = evaluateHeaders(rules, route);
        expect(headers.get("cache-control")).toEqual(["public, max-age=31536000, immutable"]);
      }
    },
  );

  test.each(headerFiles)("revalidates the unhashed Pagefind worker after an hour in $path", ({ path }) => {
    const rules = parseHeaders(readFileSync(`${root}/${path}`, "utf8"));
    expect(evaluateHeaders(rules, "/pagefind/pagefind-worker.js").get("cache-control")).toEqual([
      "public, max-age=3600, stale-while-revalidate=86400",
    ]);
  });

  test.each(headerFiles)("applies explicit single Cache-Control and UTF-8 types across routes in $path", ({ path }) => {
    const rules = parseHeaders(readFileSync(`${root}/${path}`, "utf8"));
    for (const route of ["/", "/docs/install/", "/ar/docs/install/", "/zh/docs/install/", "/icons/"]) {
      expect(evaluateHeaders(rules, route).get("cache-control")).toEqual(["public, max-age=0, must-revalidate"]);
    }
    for (const route of ["/favicon.svg", "/favicon.ico", "/icon-192.png", "/apple-touch-icon.png", "/og.png"]) {
      const cc = evaluateHeaders(rules, route).get("cache-control");
      expect(cc).toHaveLength(1);
      expect(cc?.[0]).toContain("max-age=86400");
    }
    const md = evaluateHeaders(rules, "/docs/install.md");
    expect(md.get("content-type")).toEqual(["text/markdown; charset=utf-8"]);
    expect(md.get("cache-control")).toHaveLength(1);
    const txt = evaluateHeaders(rules, "/llms.txt");
    expect(txt.get("content-type")).toEqual(["text/plain; charset=utf-8"]);
    expect(txt.get("cache-control")).toHaveLength(1);
  });
});
