import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const packageRoot = fileURLToPath(new URL("..", import.meta.url));
const bin = join(packageRoot, "bin/brand.ts");

let root = "";
let counter = 0;

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "brand-doctor-"));
});

afterAll(() => {
  rmSync(root, { recursive: true, force: true });
});

function fixture(files: Record<string, string>): string {
  counter++;
  const dir = join(root, `case-${counter}`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "package.json"), '{"name":"fixture","private":true,"type":"module"}\n');
  for (const [path, text] of Object.entries(files)) {
    const file = join(dir, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
  return dir;
}

function run(cwd: string, args: string[]) {
  const result = Bun.spawnSync([process.execPath, bin, ...args], {
    cwd,
    env: { ...process.env, npm_config_registry: "http://127.0.0.1:1" },
    stdout: "pipe",
    stderr: "pipe",
  });
  return {
    status: result.exitCode,
    stdout: result.stdout.toString(),
    stderr: result.stderr.toString(),
  };
}

describe("doctor", () => {
  test("clean fixture exits 0", () => {
    const dir = fixture({
      "brand.config.json": JSON.stringify({
        scopes: [{ name: "ui", paths: ["src"], stylesheet: "src/styles/global.css", rules: ["colors"] }],
      }),
      "src/styles/global.css": '@import "tailwindcss";\n@import "@hmziqrs/brand-core";\n',
    });
    const result = run(dir, ["doctor"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("ok    config");
    expect(result.stdout).toContain("ok    stylesheet");
    expect(result.stdout).toContain("ok    tools       bun lint, bun fmt");
    expect(result.stdout).toContain("ok    registry");
    expect(result.stdout).toContain("ok    runtime");
  });

  test("invalid config exits 1 and prints fix hint", () => {
    const dir = fixture({
      "brand.config.json": "{ not json",
    });
    const result = run(dir, ["doctor"]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("fail  config");
    expect(result.stdout).toContain("fix:");
  });

  test("missing configured stylesheet exits 1", () => {
    const dir = fixture({
      "brand.config.json": JSON.stringify({
        scopes: [{ name: "ui", paths: ["src"], stylesheet: "src/styles/missing.css", rules: ["classes"] }],
      }),
    });
    const result = run(dir, ["doctor"]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("fail  stylesheet");
    expect(result.stdout).toContain("fix:");
  });

  test("--json returns ok and checks array shape", () => {
    const dir = fixture({
      "brand.config.json": JSON.stringify({
        scopes: [{ name: "ui", paths: ["src"], stylesheet: "src/styles/global.css", rules: ["colors"] }],
      }),
      "src/styles/global.css": '@import "tailwindcss";\n@import "@hmziqrs/brand-core";\n',
    });
    const result = run(dir, ["doctor", "--json"]);
    expect(result.status).toBe(0);
    const payload = JSON.parse(result.stdout) as {
      ok: boolean;
      checks: { id: string; status: string; detail: string; fix?: string }[];
    };
    expect(payload.ok).toBe(true);
    expect(payload.checks.map((item) => item.id)).toEqual([
      "config",
      "framework",
      "packages",
      "stylesheet",
      "tools",
      "registry",
      "runtime",
    ]);
    for (const check of payload.checks) {
      expect(["ok", "warn", "fail"]).toContain(check.status);
      expect(typeof check.detail).toBe("string");
    }
  });

  test("unknown flag exits 2", () => {
    const dir = fixture({});
    const result = run(dir, ["doctor", "--bogus"]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("Usage: hmziq-brand doctor");
  });
});
