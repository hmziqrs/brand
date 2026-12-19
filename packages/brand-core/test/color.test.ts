import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "bun:test";
import {
  color,
  contrast,
  hues,
  hueUses,
  inBand,
  kitPairs,
  measure,
  over,
  parseColor,
  readTheme,
  resolve,
  sameElement,
  svgPaint,
  themeParity,
  toHex,
} from "../src/color";

const must = <T>(value: T | null | undefined): T => {
  if (value == null) throw new Error("Missing test value");
  return value;
};

const themeCss = ["../palette.css", "../system.css"]
  .map((file) => readFileSync(fileURLToPath(new URL(file, import.meta.url)), "utf8"))
  .join("\n");

describe("parseColor", () => {
  it("parses oklch into gamma-encoded rgb", () => {
    const c = must(parseColor("oklch(0.5 0.1 20)"));
    expect(c).not.toBeNull();
    expect(c.alpha).toBe(1);
    for (const channel of c.rgb) {
      expect(channel).toBeGreaterThanOrEqual(0);
      expect(channel).toBeLessThanOrEqual(1);
    }
  });

  it("takes the lightness and the alpha as percentages", () => {
    expect(must(parseColor("oklch(50% 0.1 20)")).rgb).toEqual(must(parseColor("oklch(0.5 0.1 20)")).rgb);
    expect(must(parseColor("oklch(0.5 0.1 20 / 40%)")).alpha).toBeCloseTo(0.4, 5);
    expect(must(parseColor("oklch(0.5 0.1 20 / 0.25)")).alpha).toBe(0.25);
  });

  it("parses #rrggbb, and refuses anything else", () => {
    expect(must(parseColor("#FAFAFA")).rgb).toEqual([250 / 255, 250 / 255, 250 / 255]);
    expect(parseColor("red")).toBeNull();
    expect(parseColor("oklch(1 0)")).toBeNull();
  });
});

describe("color math", () => {
  it("contrast: white against black is 21, a color against itself is 1", () => {
    expect(contrast([1, 1, 1], [0, 0, 0])).toBeCloseTo(21, 5);
    expect(contrast([0.3, 0.5, 0.7], [0.3, 0.5, 0.7])).toBe(1);
  });

  it("over: paints the top color over the bottom, the way browsers blend", () => {
    expect(over({ rgb: [1, 0, 0], alpha: 0.5 }, [0, 0, 1])).toEqual([0.5, 0, 0.5]);
    expect(over({ rgb: [1, 0, 0], alpha: 0 }, [0, 0, 1])).toEqual([0, 0, 1]);
  });

  it("toHex: round trips a hex color", () => {
    expect(toHex(must(parseColor("#010203")).rgb)).toBe("#010203");
  });
});

describe("readTheme", () => {
  const css = `
    /* a comment with :root { --ignored: 1 } */
    :root { --a: one; --b: var(--a); --gone: yes }
    .band { --skipped: 1 }
    .dark { --a: two }
    :root, .dark { --shared: three }
  `;

  it("light gets :root, dark gets :root and .dark in cascade order", () => {
    const tokens = readTheme(css);
    expect(tokens.light["--a"]).toBe("one");
    expect(tokens.dark["--a"]).toBe("two");
    expect(tokens.light["--shared"]).toBe("three");
    expect(tokens.dark["--shared"]).toBe("three");
    expect(tokens.light["--skipped"]).toBeUndefined();
  });

  it("reads rules nested in @layer, and skips @theme blocks", () => {
    const tokens = readTheme(`
      @layer base { :root { --a: 1 } .dark { --a: 2 } }
      @theme inline { --x: 1 }
    `);
    expect(tokens.light["--a"]).toBe("1");
    expect(tokens.dark["--a"]).toBe("2");
    expect(tokens.light["--x"]).toBeUndefined();
    expect(tokens.dark["--x"]).toBeUndefined();
  });

  it(".light feeds light, .dark feeds dark and glass, and glass-dark overrides glass", () => {
    const tokens = readTheme(".light { --a: 1 } .dark { --a: 2 }");
    expect(tokens.light["--a"]).toBe("1");
    expect(tokens.dark["--a"]).toBe("2");
    expect(tokens.glass["--a"]).toBe("2");
    const glass = readTheme(`.light { --a: 1 } .dark { --a: 2 } [data-variant="glass-dark"] { --a: 3 }`);
    expect(glass.glass["--a"]).toBe("3");
    expect(glass.dark["--a"]).toBe("2");
  });

  it("resolve follows var() references, and refuses missing and circular ones", () => {
    const tokens = readTheme(css);
    expect(resolve(tokens.light, "--b")).toBe("one");
    expect(resolve(tokens.dark, "--b")).toBe("two");
    expect(() => resolve(tokens.light, "--nope")).toThrow(/no --nope/);
    const loop = readTheme(":root { --self: var(--self) }");
    expect(() => resolve(loop.light, "--self")).toThrow(/itself/);
  });

  it("color: reads color-mix against another token, and against transparent", () => {
    const tokens = readTheme(`
      :root {
        --ink: oklch(0.5 0.1 20);
        --paper: oklch(0.9 0.02 100);
        --half: color-mix(in oklab, var(--ink) 50%, var(--paper));
        --veil: color-mix(in oklab, var(--ink) 50%, transparent);
      }
    `).light;
    const ink = color(tokens, "ink");
    const paper = color(tokens, "paper");
    const half = color(tokens, "half");
    expect(half.alpha).toBe(1);
    half.rgb.forEach((channel, i) => expect(channel).toBeGreaterThan(Math.min(ink.rgb[i] ?? 0, paper.rgb[i] ?? 0)));
    const veil = color(tokens, "veil");
    expect(veil.rgb).toEqual(ink.rgb);
    expect(veil.alpha).toBeCloseTo(0.5, 5);
    expect(() => color(tokens, "gone")).toThrow();
  });
});

describe("themeParity", () => {
  it("flags a non-color token that differs between light and dark", () => {
    const problems = themeParity(
      ':root, .light { --font-weight-normal: 450 } .dark, [data-variant="glass-dark"] { --font-weight-normal: 400 }',
    );
    expect(problems.some((p) => p.includes("--font-weight-normal differs between light"))).toBe(true);
  });

  it("accepts colors that differ, when every scope declares them", () => {
    expect(
      themeParity(':root, .light { --bg: oklch(1 0 0) } .dark, [data-variant="glass-dark"] { --bg: oklch(0.145 0 0) }'),
    ).toEqual([]);
  });

  it("flags a color that is only declared under :root and .dark", () => {
    const problems = themeParity(":root { --bg: oklch(1 0 0) } .dark { --bg: oklch(0.1 0 0) }");
    expect(
      problems.some((p) =>
        p.includes('--bg changes with the theme but is not declared under .light, [data-variant="glass-dark"]'),
      ),
    ).toBe(true);
  });
});

describe("kit status pairs", () => {
  it("measure takes a pair list, and measures the kit's status pairs", () => {
    const css = `
      :root { --background: oklch(1 0 0); --error: oklch(0.5 0.2 25); --error-foreground: oklch(1 0 0); --success: oklch(0.5 0.2 150); --success-foreground: oklch(1 0 0); --warning: oklch(0.8 0.15 80); --warning-foreground: oklch(0.2 0 0); --info: oklch(0.5 0.15 250); --info-foreground: oklch(1 0 0) }
      .dark { --background: oklch(0.145 0 0); --error: oklch(0.6 0.2 25); --error-foreground: oklch(1 0 0); --success: oklch(0.6 0.2 150); --success-foreground: oklch(1 0 0); --warning: oklch(0.8 0.15 80); --warning-foreground: oklch(0.2 0 0); --info: oklch(0.6 0.15 250); --info-foreground: oklch(1 0 0) }
    `;
    expect(measure(css, kitPairs)).toHaveLength(4);
  });
});

describe("alpha, kept out of the hex", () => {
  it("the dark line token carries its 0.22 alpha, and svgPaint emits it as an opacity attribute", () => {
    const dark = readTheme(themeCss).dark;
    const line = color(dark, "line");
    expect(line.alpha).toBeCloseTo(0.22, 5);
    expect(toHex(line.rgb)).toBe(toHex(color(dark, "foreground").rgb));
    expect(toHex(line.rgb)).toBe("#FAFAFA");
    expect(svgPaint(line)).toBe('fill="#FAFAFA" fill-opacity="0.22"');
    expect(svgPaint(line, "stroke")).toBe('stroke="#FAFAFA" stroke-opacity="0.22"');
  });

  it("opaque colors paint as plain hex, with no opacity attribute", () => {
    const light = readTheme(themeCss).light;
    expect(svgPaint(color(light, "background"))).toBe('fill="#FFFFFF"');
  });
});

describe("bands", () => {
  it("readTheme collects band rules apart, without leaking them into a mode", () => {
    const css = `
      :root { --a: root }
      .band-orange { --a: band; --b: only-in-band }
    `;
    const theme = readTheme(css);
    expect(theme.bands["band-orange"]?.["--a"]).toBe("band");
    expect(theme.bands["band-orange"]?.["--b"]).toBe("only-in-band");
    expect(theme.light["--a"]).toBe("root");
    expect(theme.dark["--a"]).toBe("root");
    expect(theme.light["--b"]).toBeUndefined();
    expect(readTheme(":root { --a: 1 }").bands).toEqual({});
  });

  it("inside .band-brand the tokens flip, and var() resolves in the mode below it", () => {
    const theme = readTheme(themeCss);
    for (const mode of ["dark", "light"] as const) {
      const band = inBand(theme, mode, "band-brand");
      expect(color(band, "background").rgb).toEqual(color(theme[mode], "brand").rgb);
      expect(color(band, "foreground").rgb).toEqual(color(theme[mode], "on-brand").rgb);
      expect(color(band, "primary").rgb).toEqual(color(theme[mode], "on-brand").rgb);
      expect(color(band, "mark-square")).toEqual(color(theme[mode], "mark-square"));
      expect(color(band, "border").alpha).toBeCloseTo(0.22, 5);
      expect(color(band, "border").rgb).toEqual(color(theme[mode], "on-brand").rgb);
      expect(color(band, "blue")).toEqual(color(theme[mode], "blue"));
    }
    expect(color(inBand(theme, "dark", "band-brand"), "background").rgb).toEqual(
      color(inBand(theme, "light", "band-brand"), "background").rgb,
    );
    expect(color(inBand(theme, "dark", "band-brand"), "muted").rgb).not.toEqual(
      color(inBand(theme, "light", "band-brand"), "muted").rgb,
    );
  });

  it("keeps .band-orange as an alias of .band-brand", () => {
    const theme = readTheme(themeCss);
    for (const mode of ["dark", "light"] as const) {
      for (const token of ["background", "foreground", "primary", "mark-square", "border", "muted"]) {
        expect(color(inBand(theme, mode, "band-orange"), token)).toEqual(
          color(inBand(theme, mode, "band-brand"), token),
        );
      }
    }
  });

  it("resolves a band and a mode on the same element in cascade order", () => {
    const theme = readTheme(themeCss);
    const darkBrand = sameElement(themeCss, ["dark", "band-brand"]);
    const darkBand = inBand(theme, "dark", "band-brand");
    for (const token of Object.keys(theme.bands["band-brand"] ?? {})) {
      expect(color(darkBrand, token)).toEqual(color(darkBand, token));
    }
    expect(color(darkBrand, "chart-1")).toEqual(color(darkBand, "primary"));
    const lightBrand = sameElement(themeCss, ["light", "band-brand"]);
    expect(color(lightBrand, "background").rgb).toEqual(color(theme.light, "brand").rgb);
    expect(color(lightBrand, "chart-1")).toEqual(color(inBand(theme, "light", "band-brand"), "primary"));
    const lightGray = sameElement(themeCss, ["light", "band-gray"]);
    const lightBand = inBand(theme, "light", "band-gray");
    for (const token of Object.keys(theme.bands["band-gray"] ?? {})) {
      expect(color(lightGray, token)).toEqual(color(lightBand, token));
    }
    const glassBrand = sameElement(themeCss, ["glass-dark", "band-brand"]);
    expect(color(glassBrand, "background").rgb).toEqual(color(theme.glass, "brand").rgb);
  });

  it("inBand refuses a band theme.css doesn't define", () => {
    expect(() => inBand(readTheme(themeCss), "dark", "band-none")).toThrow(/no \.band-none rule/);
  });
});

describe("the pairs people actually read", () => {
  it("lists every hue in theme.css order, each with its uses", () => {
    expect(hues[0]).toBe("red");
    expect(hues[hues.length - 1]).toBe("pink");
    expect(Object.keys(hueUses)).toEqual([...hues]);
  });

  it("measures the real palette, and every pair passes AA in both modes, the brand orange in dark", () => {
    const results = measure(themeCss);
    expect(results.length).toBeGreaterThan(0);
    for (const r of results) {
      expect(r.ratio.dark).toBeGreaterThanOrEqual(r.min);
      if (!r.waived) expect(r.ratio.light).toBeGreaterThanOrEqual(r.min);
      expect(r.pass).toBe(true);
    }
  });

  it("waives light mode only for brand pairs drawn in the brand orange itself", () => {
    const light = readTheme(themeCss).light;
    const brand = color(light, "brand").rgb;
    const waived = measure(themeCss).filter((r) => r.waived);
    expect(waived.length).toBeGreaterThan(0);
    for (const r of waived) expect(color(light, r.fg).rgb).toEqual(brand);
    const pair = { group: "Brand", label: "x", fg: "ink", bg: "background", min: 4.5, brand: true } as const;
    const oneOrange = ":root { --background: #FFFFFF; --brand: #FFB070; --ink: var(--brand) }";
    expect(measure(oneOrange, [pair])[0]).toMatchObject({ waived: true });
    const faded = themeCss + "\n.light { --brand-ink: oklch(0.72 0.165 52 / 50%); }";
    const link = measure(faded).find((result) => result.fg === "brand-ink" && result.bg === "background");
    expect(link).toMatchObject({ waived: false, pass: false });
    const ownInk = ":root { --background: #FFFFFF; --brand: #FFB070; --ink: #FFB071 }";
    expect(measure(ownInk, [pair])[0]).toMatchObject({ waived: false, pass: false });
    expect(measure(oneOrange, [{ ...pair, brand: false }])[0]).toMatchObject({ waived: false, pass: false });
  });
});

describe("the approved brand orange", () => {
  const approved = must(parseColor("oklch(0.72 0.165 52)"));
  const roles = [
    "orange",
    "primary",
    "brand",
    "brand-ink",
    "brand-display",
    "orange-ink",
    "code-token-keyword",
    "ring",
    "sidebar-ring",
    "mark-square",
    "sidebar-primary",
    "chart-1",
  ];

  it("is one opaque bright orange for every brand role in light, dark and glass-dark", () => {
    const theme = readTheme(themeCss);
    const scopes = { light: theme.light, dark: theme.dark, "glass-dark": theme.glass };
    expect(approved.alpha).toBe(1);
    expect(toHex(approved.rgb)).toBe("#F38230");
    for (const [scope, tokens] of Object.entries(scopes)) {
      for (const role of roles) {
        expect(color(tokens, role), scope + " --" + role).toEqual(approved);
      }
    }
  });
});
