import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { contrastMark, contrastPassSummary, type ContrastMeasure } from "../src/contrast-summary.ts";

let dir = "";
const cli = join(import.meta.dir, "../bin/brand.ts");
const paletteCss = readFileSync(join(import.meta.dir, "../../brand-core/palette.css"), "utf8");
const run = (args: string[], cwd: string) => spawnSync(process.execPath, [cli, ...args], { cwd, encoding: "utf8" });
const write = (root: string, path: string, text: string): string => {
  const file = join(root, path);
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, text);
  return file;
};

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "brand-contrast-"));
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("contrast command", () => {
  test("measures the hmziq palette with no config", () => {
    const root = join(dir, "default");
    mkdirSync(root, { recursive: true });
    const out = run(["contrast"], root);
    expect(out.status).toBe(0);
    expect(out.stdout).toContain("pairs pass AA in dark and light");
  });

  test("measures a theme passed with --theme", () => {
    const root = join(dir, "themed");
    const palette = write(root, "src/palette.css", paletteCss);
    const out = run(["contrast", "--theme", palette], root);
    expect(out.status).toBe(0);
    expect(out.stdout).toContain("pairs pass AA");
  });

  test("uses brand.config theme when the flag is absent", () => {
    const root = join(dir, "configured");
    write(root, "src/palette.css", paletteCss);
    write(root, "brand.config.json", JSON.stringify({ theme: "src/palette.css", scopes: [] }));
    const out = run(["contrast"], root);
    expect(out.status).toBe(0);
    expect(out.stdout).toContain("pairs pass AA");
  });

  test("reports the required tokens a half-migrated palette misses", () => {
    const root = join(dir, "partial");
    const palette = write(
      root,
      "palette.css",
      ":root { --background: oklch(1 0 0); --foreground: oklch(0.1 0 0); --brand: oklch(0.5 0.2 255); --on-brand: oklch(1 0 0) }",
    );
    const out = run(["contrast", "--theme", palette], root);
    expect(out.status).toBe(1);
    expect(out.stderr).toContain("missing light");
    expect(out.stderr).toContain("--brand-ink");
    expect(out.stderr).toContain("missing dark");
  });

  test("adds the kit status pairs when brand-astro is installed", () => {
    const root = join(dir, "with-kit");
    write(
      root,
      "node_modules/@hmziqrs/brand-astro/package.json",
      JSON.stringify({ name: "@hmziqrs/brand-astro", version: "0.0.0", exports: { "./*": "./src/*" } }),
    );
    write(
      root,
      "node_modules/@hmziqrs/brand-astro/src/styles/kit.css",
      ':root, .light, .dark, [data-variant="glass-dark"] { --error: oklch(0.5 0.2 25); --error-foreground: oklch(1 0 0); --success: oklch(0.5 0.2 150); --success-foreground: oklch(1 0 0); --warning: oklch(0.8 0.15 80); --warning-foreground: oklch(0.2 0 0); --info: oklch(0.5 0.15 250); --info-foreground: oklch(1 0 0) }',
    );
    const out = run(["contrast", "--all"], root);
    expect(out.status).toBe(0);
    expect(out.stdout).toContain("Error fill text (kit)");
    expect(out.stdout).toContain(
      "46 of 53 pairs pass AA in dark and light. 7 pass in dark only and have a light-mode waiver.",
    );
  });

  test("marks a pair that passes only by its brand waiver as waived, and still exits 0", () => {
    const root = join(dir, "waived");
    mkdirSync(root, { recursive: true });
    const summaryOnly = run(["contrast"], root);
    expect(summaryOnly.status).toBe(0);
    expect(summaryOnly.stdout.trim().split("\n")).toHaveLength(2);
    expect(summaryOnly.stdout).toContain("pairs pass AA in dark and light");
    const out = run(["contrast", "--all"], root);
    expect(out.status).toBe(0);
    const line = (label: string) => out.stdout.split("\n").find((row) => row.includes(label)) ?? "";
    expect(line("Brand links on the page")).toMatch(
      /^waived Brand links on the page +dark  7\.6  light  2\.6  \(min 4\.5\)$/,
    );
    expect(line("Body text on the page")).toMatch(/^ok {5}Body text on the page +dark/);
    const labelColumns = new Set(
      out.stdout
        .split("\n")
        .filter((row) => / dark +\d/.test(row))
        .map((row) => row.indexOf(" dark ")),
    );
    expect(labelColumns.size).toBe(1);
    expect(out.stdout).not.toMatch(/^ok +Brand links on the page/m);
  });

  test("prints FAIL and exits 1 for a pair below AA that no waiver covers", () => {
    const root = join(dir, "failing");
    const palette = write(
      root,
      "palette.css",
      paletteCss.replace(/--foreground: [^;]+;/, "--foreground: oklch(0.95 0 0);"),
    );
    const out = run(["contrast", "--theme", palette], root);
    expect(out.status).toBe(1);
    expect(out.stdout).toMatch(/^FAIL +Body text on the page/m);
    expect(out.stdout).not.toMatch(/^waived /m);
    const all = run(["contrast", "--theme", palette, "--all"], root);
    expect(all.status).toBe(1);
    expect(all.stdout).toMatch(/^FAIL {3}Body text on the page/m);
    expect(all.stdout).toMatch(/^waived Brand links on the page/m);
  });

  test("a missing theme file is a usage error", () => {
    const root = join(dir, "missing");
    mkdirSync(root, { recursive: true });
    const out = run(["contrast", "--theme", "nope.css"], root);
    expect(out.status).toBe(2);
    expect(out.stderr).toContain("Theme not found");
  });

  test("json output and help", () => {
    const root = join(dir, "json");
    mkdirSync(root, { recursive: true });
    const json = run(["contrast", "--format", "json"], root);
    expect(json.status).toBe(0);
    expect(JSON.parse(json.stdout).pass).toBe(true);
    const jsonAlias = run(["contrast", "--json"], root);
    expect(jsonAlias.status).toBe(0);
    expect(jsonAlias.stdout).toBe(json.stdout);
    const jsonFailures = run(["contrast", "--json", "--failures-only"], root);
    expect(jsonFailures.status).toBe(0);
    expect(JSON.parse(jsonFailures.stdout).results).toEqual([]);
    const help = run(["contrast", "--help"], root);
    expect(help.status).toBe(0);
    expect(help.stdout).toContain("--theme");
  });

  test("a waived pair that misses AA in dark prints FAIL and exits 1", () => {
    const root = join(dir, "dark-fail");
    const palette = write(root, "palette.css", `${paletteCss}\n.dark { --orange: oklch(0.3 0.1 52); }\n`);
    const out = run(["contrast", "--theme", palette], root);
    expect(out.status).toBe(1);
    expect(out.stdout).toMatch(/^FAIL +Brand links on the page/m);
    expect(out.stdout).not.toMatch(/^waived/m);
    expect(out.stdout).not.toContain("pass AA in dark and light");
    expect(out.stderr).toContain("Contrast failed");
  });

  test("a brand that passes AA in both modes reports no waivers", () => {
    const root = join(dir, "no-waiver");
    const palette = write(
      root,
      "palette.css",
      `${paletteCss}\n.light { --orange: oklch(0.5 0.15 45); --on-orange: oklch(1 0 0); }\n`,
    );
    const out = run(["contrast", "--theme", palette], root);
    expect(out.status).toBe(0);
    expect(out.stdout).not.toMatch(/^waived/m);
    expect(out.stdout).toMatch(/^All \d+ pairs pass AA in dark and light\.$/m);
    expect(out.stdout).not.toContain("light-mode waiver");
  });
});

describe("contrast summary", () => {
  const pair = (dark: number, light: number, waived: boolean): ContrastMeasure => ({
    label: "pair",
    min: 4.5,
    ratio: { dark, light },
    waived,
    pass: dark >= 4.5 && (waived || light >= 4.5),
  });

  test("failure wins over a waiver the pair is eligible for", () => {
    expect(contrastMark(pair(3, 2, true))).toBe("FAIL");
    expect(contrastMark(pair(3, 7, true))).toBe("FAIL");
    expect(contrastMark(pair(7, 2, false))).toBe("FAIL");
  });

  test("only a light miss the waiver covers counts as waived", () => {
    expect(contrastMark(pair(7, 2, true))).toBe("waived");
    expect(contrastMark(pair(7, 5, true))).toBe("ok");
    expect(contrastMark(pair(7, 5, false))).toBe("ok");
  });

  test("counts both-mode passes and light waivers", () => {
    expect(contrastPassSummary([pair(7, 2, true), pair(7, 5, true), pair(7, 5, false)])).toBe(
      "2 of 3 pairs pass AA in dark and light. 1 passes in dark only and has a light-mode waiver.",
    );
    expect(contrastPassSummary([pair(7, 5, true), pair(7, 5, false)])).toBe("All 2 pairs pass AA in dark and light.");
  });
});
