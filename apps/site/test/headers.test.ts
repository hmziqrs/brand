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
