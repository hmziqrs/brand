import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";
import { describe, expect, it } from "bun:test";
import type { Ctx } from "../../../assets/social/source/parts.ts";
import { signedCardSvg, signedPath, signedSite } from "../../../assets/social/source/signed.ts";
import { color, parseColor, readTheme, svgPaint, toHex } from "../src/color";
import { paletteTokens } from "../src/palette";
import { defineSite } from "../src/site";
import {
  colorTokenNames,
  colors,
  cssVars,
  dark,
  fontFiles,
  fonts,
  fontStacks,
  fontWeights,
  light,
  radii,
  tokens,
} from "../src/tokens";
import { buildTokens, camel } from "../src/tokens-build";

const core = fileURLToPath(new URL("..", import.meta.url));
const repoFonts = fileURLToPath(new URL("../../../assets/fonts", import.meta.url));
const css = ["palette.css", "system.css"].map((name) => readFileSync(join(core, name), "utf8")).join("\n");
const theme = readTheme(css);

describe("tokens", () => {
  it("matches the theme CSS (run bun run --cwd packages/brand-core tokens when it drifts)", () => {
    expect(buildTokens(css, readdirSync(repoFonts))).toEqual<unknown>(tokens);
  });

  it("has every palette token in both modes", () => {
    expect<readonly string[]>(colorTokenNames).toEqual(paletteTokens.map(camel));
    for (const mode of ["light", "dark"] as const) expect(Object.keys(colors[mode])).toEqual([...colorTokenNames]);
  });

  it("agrees with the color math the kit uses", () => {
    for (const mode of ["light", "dark"] as const) {
      for (const name of colorTokenNames) {
        const token = colors[mode][name];
        const expected = color(theme[mode], token.cssVar);
        expect(token.hex, `${mode} ${name}`).toBe(toHex(expected.rgb));
        expect(token.alpha, `${mode} ${name}`).toBeCloseTo(expected.alpha, 3);
        expect(token.hex).toMatch(/^#[0-9A-F]{6}$/);
        expect(token.solid).toMatch(/^#[0-9A-F]{6}$/);
        expect(token.rgb).toMatch(/^rgb\(\d{1,3} \d{1,3} \d{1,3}(?: \/ [\d.]+)?\)$/);
        if (token.alpha === 1) expect(token.solid).toBe(token.hex);
      }
    }
  });

  it("keeps oklch, hex and the CSS variables in step", () => {
    for (const mode of ["light", "dark"] as const) {
      for (const name of colorTokenNames) {
        const token = colors[mode][name];
        const parsed = parseColor(token.oklch);
        expect(parsed, `${mode} ${name}: ${token.oklch}`).not.toBeNull();
        expect(toHex(parsed?.rgb ?? [0, 0, 0]), `${mode} ${name}`).toBe(token.hex);
        expect(cssVars[mode][token.cssVar]).toBe(token.oklch);
        expect(toHex(color(cssVars[mode], token.cssVar).rgb)).toBe(token.hex);
      }
    }
  });

  it("flattens translucent colors over the mode's background", () => {
    expect(dark.border.alpha).toBeLessThan(1);
    expect(dark.border.solid).not.toBe(dark.border.hex);
    expect(light.background.hex).toBe("#FFFFFF");
    expect(dark.brand.hex).toBe(toHex(color(theme.dark, "--brand").rgb));
  });

  it("carries radii, weights, stacks and the bundled fonts", () => {
    expect(radii.base).toEqual({ css: "0.625rem", px: 10 });
    expect(radii.card.px).toBe(14);
    expect(radii.pill.px).toBe(9999);
    expect(fontWeights).toEqual({ light: 300, normal: 400, medium: 500, semibold: 600 });
    expect(fontStacks.sans).toContain("Onest");
    expect(fontStacks.mono).toContain("JetBrains Mono");
    expect(fontFiles({ family: "Onest", format: "truetype" }).map((font) => font.weight)).toEqual([400, 500, 600]);
    expect(fontFiles({ format: "woff2" }).map((font) => font.weight)).toEqual(["variable"]);
    for (const font of fonts) {
      expect(existsSync(join(repoFonts, font.file)), font.file).toBe(true);
      expect(font.specifier).toBe(`@hmziqrs/brand-core/${font.path}`);
    }
  });
});

describe("social rendering with static tokens", () => {
  const ctx: Ctx = {
    Resvg,
    fontFiles: fontFiles({ family: "Onest", format: "truetype" }).map((font) => join(repoFonts, font.file)),
    color,
    svgPaint,
  };
  const site = defineSite({ id: "acme", url: "https://acme.test/blog/", name: "Acme", maker: "by Ada" });

  it("derives the card's host and byline from the site", () => {
    expect(signedSite(site, "Ac")).toEqual({ name: site.wordmark, byline: "by Ada", symbol: "Ac", host: "acme.test" });
    expect(signedSite({ url: "https://x.test", name: "X", maker: false }, "X")).toEqual({
      name: "X",
      symbol: "X",
      host: "x.test",
    });
    expect(signedPath("https://acme.test/blog/post/", site)).toBe("/blog/post");
    expect(signedPath("/", site)).toBe("");
  });

  it("draws the same card from cssVars as from the theme CSS", () => {
    const card = {
      width: 1200,
      height: 630,
      site: signedSite(site, "Ac"),
      title: "Static tokens",
      lede: "No CSS parsing",
      path: "/tokens",
      rings: "seed",
    };
    expect(signedCardSvg(ctx, cssVars.dark, card)).toBe(signedCardSvg(ctx, theme.dark, card));
  });
});
