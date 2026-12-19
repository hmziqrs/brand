import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkHtml, checkSource } from "../index.ts";
import { lineAt } from "../src/files.ts";

const packageRoot = fileURLToPath(new URL("..", import.meta.url));
const repoRoot = fileURLToPath(new URL("../../..", import.meta.url));
const bin = join(packageRoot, "bin/brand.ts");

let scratch = "";

beforeAll(() => {
  scratch = mkdtempSync(join(tmpdir(), "brand-wave2-"));
});
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

function write(rel: string, text: string): string {
  const full = join(scratch, rel);
  mkdirSync(join(full, ".."), { recursive: true });
  writeFileSync(full, text);
  return full;
}

function run(args: string[], cwd = packageRoot) {
  const result = Bun.spawnSync([process.execPath, bin, ...args], { cwd, stdout: "pipe", stderr: "pipe" });
  return {
    status: result.exitCode,
    stdout: result.stdout.toString(),
    stderr: result.stderr.toString(),
  };
}

describe("wave 2 CLI ergonomics", () => {
  test("find --need runs multiple queries in one invocation", () => {
    const out = run([
      "find",
      "--need",
      "sortable table",
      "--need",
      "empty state",
      "--compact",
      "--framework",
      "svelte",
    ]);
    expect(out.status).toBe(0);
    expect(out.stdout).toContain("[sortable table]");
    expect(out.stdout).toContain("SortableHead");
    expect(out.stdout).toContain("[empty state]");
    expect(out.stdout).toContain("EmptyState");
  });

  test("i18n find matches English brand message keys and validates bad args", () => {
    const out = run(["i18n", "find", "sign in"], repoRoot);
    expect(out.status).toBe(0);
    expect(out.stdout).toContain('brandkit_auth_sign_in: "Sign in"');
    expect(out.stdout).not.toContain("brandkit_app_collection_toolbar_updating");

    expect(run(["i18n", "--format", "bogus"], repoRoot).status).toBe(2);
    expect(run(["i18n", "--bogus"], repoRoot).status).toBe(2);
    const findJson = run(["i18n", "find", "sign in", "--json"], repoRoot);
    expect(findJson.status).toBe(0);
    const hits = JSON.parse(findJson.stdout) as { key: string; value: string }[];
    expect(hits.some((hit) => hit.key === "brandkit_auth_sign_in")).toBe(true);
  });

  test("check emits rule messages once, supports --compact/--errors-only/--max, and keeps json stderr clean", () => {
    const dir = join(scratch, "check-compact");
    write("check-compact/src/a.svelte", "<p>One</p><p>Two</p>\n");
    write(
      "check-compact/brand.config.json",
      JSON.stringify({
        scopes: [{ name: "web", paths: ["src"], profile: "hmziq", enable: ["literal-text"], warn: ["literal-text"] }],
      }),
    );

    const compact = run(["check", "--compact", "--no-html"], dir);
    expect(compact.status).toBe(0);
    expect(compact.stdout.match(/literal UI text/g)).toHaveLength(1);
    expect(compact.stdout).toContain("One · Two");

    const errorsOnly = run(["check", "--errors-only", "--no-html"], dir);
    expect(errorsOnly.status).toBe(0);
    expect(errorsOnly.stdout).not.toContain("One");

    const json = run(["check", "--format", "json", "--no-html"], dir);
    expect(json.status).toBe(0);
    expect(json.stderr).toBe("");
    const parsed = JSON.parse(json.stdout) as { warnings: number; notes?: string[]; findings: unknown[] };
    expect(parsed.warnings).toBeGreaterThan(0);
    expect(parsed.notes?.length).toBeGreaterThan(0);

    const jsonAlias = run(["check", "--json", "--no-html"], dir);
    expect(jsonAlias.status).toBe(0);
    expect(jsonAlias.stdout).toBe(json.stdout);
    expect(jsonAlias.stderr).toBe("");
  });

  test("hook respects scope.warn instead of failing on warned rules", () => {
    const dir = join(scratch, "hook-warn");
    const file = write("hook-warn/src/a.svelte", "<p>Hello world</p>\n");
    write(
      "hook-warn/brand.config.json",
      JSON.stringify({ scopes: [{ name: "web", paths: ["src"], rules: ["literal-text"], warn: ["literal-text"] }] }),
    );
    const out = run(["hook", "--file", file], dir);
    expect(out.status).toBe(0);
    expect(out.stderr).toBe("");
  });
});

describe("wave 2 rule & scanner fixes", () => {
  test("lineAt returns exact 1-based lines across repeated lookups", () => {
    const text = "alpha\nbeta\ngamma\ndelta";
    expect(lineAt(text, 0)).toBe(1);
    expect(lineAt(text, 5)).toBe(1);
    expect(lineAt(text, 6)).toBe(2);
    expect(lineAt(text, 12)).toBe(3);
    expect(lineAt(text, 999)).toBe(4);
  });

  test("suppressions allows why: comments that mention banned marker names", async () => {
    const file = write("supp/a.ts", "// why: we do not use eslint-disable here\nexport const x = 1;\n");
    expect(await checkSource([file], { rules: ["suppressions"] })).toEqual([]);
  });

  test("above-h1 skips <head> and post-h1 props", async () => {
    const file = write("ah1/a.svelte", '<head><Eyebrow /></head><h1>Title</h1><Hero kicker="ok" />\n');
    expect(await checkSource([file], { rules: ["above-h1"] })).toEqual([]);
  });

  test("html above-h1 ignores class=hidden and svg text", async () => {
    write(
      "html-fp/index.html",
      '<!doctype html><html><body><main><div class="hidden">Secret</div><svg><text>Logo</text></svg><h1>Title</h1></main></body></html>',
    );
    expect(await checkHtml(join(scratch, "html-fp"), { rules: ["above-h1"] })).toEqual([]);
  });

  test("motion catches arbitrary [&:hover]:scale-105", async () => {
    const file = write("motion/a.svelte", '<button class="[&:hover]:scale-105">Go</button>\n');
    const found = await checkSource([file], { rules: ["motion"] });
    expect(found.map((f) => f.rule)).toEqual(["motion"]);
  });

  test("radius-nesting resets outer radius at rounded-none", async () => {
    const file = write(
      "rad/a.svelte",
      '<div class="rounded-card p-2"><div class="rounded-none"><div class="rounded-control">ok</div></div></div>\n',
    );
    expect(await checkSource([file], { rules: ["radius-nesting"] })).toEqual([]);
  });

  test("comments keeps scanning script blocks containing closing script literal", async () => {
    const file = write("cmt/a.svelte", '<script>const s = "</script>";\n// bad comment\n</script>\n');
    const found = await checkSource([file], { rules: ["comments"] });
    expect(found.map((f) => f.rule)).toEqual(["comments"]);
  });

  test("contrast supports --failures-only", () => {
    const out = run(["contrast", "--failures-only"]);
    expect(out.status).toBe(0);
    expect(out.stdout.trim().split("\n")).toHaveLength(2);
    expect(out.stdout).toContain("42 of 49 pairs pass AA");
  });
});
