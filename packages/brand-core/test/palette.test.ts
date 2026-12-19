import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "bun:test";
import { measure, readTheme, type Pair } from "../src/color";
import { contrastReport } from "../src/contrast";
import { paletteGaps, paletteTokens, themeColor, themeToken } from "../src/palette";

const read = (name: string): string => readFileSync(fileURLToPath(new URL(`../${name}`, import.meta.url)), "utf8");
const palette = read("palette.css");
const system = read("system.css");
const theme = `${palette}\n${system}`;
const pair: Pair = { group: "Text", label: "Ink on paper", fg: "foreground", bg: "background", min: 4.5 };

describe("the palette contract", () => {
  it("names every token palette.css declares in both modes", () => {
    const tokens = readTheme(palette);
    expect<string[]>([...paletteTokens].sort()).toEqual(Object.keys(tokens.light).sort());
    expect<string[]>([...paletteTokens].sort()).toEqual(Object.keys(tokens.dark).sort());
  });

  it("passes hmziq's palette with no gaps", () => {
    expect(paletteGaps(palette)).toEqual([]);
  });

  it("reports each missing token per mode", () => {
    const gaps = paletteGaps(
      ":root { --background: oklch(1 0 0); --brand: oklch(0.5 0.2 255) } .dark { --background: oklch(0.2 0 0) }",
    );
    const light = gaps.find((gap) => gap.mode === "light");
    const dark = gaps.find((gap) => gap.mode === "dark");
    expect(light?.tokens).not.toContain("--background");
    expect(light?.tokens).not.toContain("--brand");
    expect(light?.tokens).toContain("--on-brand");
    expect(dark?.tokens).toContain("--on-brand");
    expect(gaps.flatMap((gap) => gap.tokens).length).toBeGreaterThan(paletteTokens.length);
  });

  it("resolves a token through the composed theme", () => {
    expect(themeToken(theme, "--background", "light")).toBe("oklch(1 0 0)");
    expect(themeToken(theme, "--mark-square", "light")).toBe("oklch(0.72 0.165 52)");
    expect(themeColor(theme, "--background", "light").alpha).toBe(1);
  });
});

describe("the contrast report", () => {
  const css =
    ':root, .light { --background: oklch(1 0 0); --foreground: oklch(0.1 0 0) } .dark, [data-variant="glass-dark"] { --background: oklch(0.1 0 0); --foreground: oklch(1 0 0) }';

  it("measures both modes and passes a clean theme", () => {
    const report = contrastReport(css, { pairs: [pair] });
    expect(report.results).toHaveLength(1);
    expect(report.results[0]?.ratio.light).toBeGreaterThan(1);
    expect(report.parity).toEqual([]);
    expect(report.pass).toBe(true);
  });

  it("fails a theme that misses contract tokens", () => {
    const report = contrastReport(css, { pairs: [pair], palette: css });
    expect(report.gaps.flatMap((gap) => gap.tokens)).toContain("--brand");
    expect(report.pass).toBe(false);
  });

  it("keeps the hmziq palette measurable", () => {
    expect(measure(theme).length).toBeGreaterThan(0);
  });
});
