import type { Color, Rgb, Theme, Tokens } from "../../../packages/brand-core/src/color.ts";

export const settings = {
  width: 1200,
  height: 760,
  fonts: [
    "onest-latin-400-normal.ttf",
    "onest-latin-500-normal.ttf",
    "onest-latin-600-normal.ttf",
    "jetbrains-mono-latin-400-normal.ttf",
  ],
};

const file = {
  sans400: "onest-latin-400-normal.ttf",
  sans500: "onest-latin-500-normal.ttf",
  sans600: "onest-latin-600-normal.ttf",
  mono400: "jetbrains-mono-latin-400-normal.ttf",
};
type FontKey = keyof typeof file;

interface OutlinedFont {
  getPath(
    text: string,
    x: number,
    y: number,
    size: number,
    options: { kerning: boolean },
  ): {
    getBoundingBox(): { x1: number; y1: number; x2: number; y2: number };
    toPathData(decimals: number): string;
  };
}

type Resolver = (tokens: Tokens, name: string) => Color;
type Paint = (c: Color, as?: "fill" | "stroke") => string;
type PanelBox = { x: number; y: number; w: number; h: number; label: string };
type PanelDeps = {
  color: Resolver;
  svgPaint: Paint;
  toHex: (rgb: Rgb) => string;
  outlineFonts: Record<string, OutlinedFont>;
};

function panel(ctx: Tokens, { x, y, w, h, label }: PanelBox, { color, svgPaint, toHex, outlineFonts }: PanelDeps) {
  const paint = (name: string, as: "fill" | "stroke" = "fill") => svgPaint(color(ctx, name), as);
  const fontOf = (font: FontKey): OutlinedFont => {
    const found = outlineFonts[file[font]];
    if (!found) throw new Error(`Missing outlined font ${file[font]}`);
    return found;
  };
  const text = (
    font: FontKey,
    str: string,
    size: number,
    at: { x: number; y: number },
    anchor: "start" | "end" = "start",
  ) => {
    const path = fontOf(font).getPath(str, 0, 0, size, { kerning: true });
    const bb = path.getBoundingBox();
    const left = at.x - (anchor === "end" ? bb.x2 : bb.x1);
    return `<path transform="translate(${left.toFixed(2)} ${at.y.toFixed(2)})" d="${path.toPathData(2)}"`;
  };
  const out: string[] = [];

  out.push(
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" ${paint("background")} ${paint("border", "stroke")} stroke-width="1"/>`,
  );
  out.push(text("sans500", label, 16, { x: x + 20, y: y + 32 }) + ` ${paint("foreground")}/>`);
  out.push(
    text("mono400", `--primary ${toHex(color(ctx, "primary").rgb)}`, 11, { x: x + w - 20, y: y + 32 }, "end") +
      ` ${paint("muted-foreground")}/>`,
  );

  const swatches = ["primary", "mark-square", "foreground", "muted-foreground", "card", "orange"];
  swatches.forEach((name: string, i: number) => {
    const sx = x + 20 + i * 42;
    out.push(
      `<rect x="${sx}" y="${y + 48}" width="30" height="30" rx="6" ${paint(name)} ${paint("border", "stroke")} stroke-width="1"/>`,
    );
  });
  out.push(text("mono400", swatches.join(" · "), 9, { x: x + 20, y: y + 94 }) + ` ${paint("muted-foreground")}/>`);

  const ringY = y + 132;
  for (let i = 0; i < 3; i++) {
    out.push(
      `<circle cx="${x + 36 + i * 40}" cy="${ringY}" r="16" fill="none" ${paint("line", "stroke")} stroke-width="3.5"/>`,
    );
  }
  out.push(
    `<circle cx="${x + 192}" cy="${ringY}" r="16" fill="none" ${paint("foreground", "stroke")} stroke-width="3.5"/>`,
  );
  out.push(text("mono400", "--line, alpha kept", 9, { x: x + 20, y: ringY + 34 }) + ` ${paint("muted-foreground")}/>`);
  out.push(text("mono400", "toHex alone", 9, { x: x + 176, y: ringY + 34 }) + ` ${paint("muted-foreground")}/>`);

  out.push(text("sans600", "hmziq Onest 600", 20, { x: x + 20, y: y + 200 }) + ` ${paint("foreground")}/>`);
  out.push(text("sans500", "Onest 500, medium", 15, { x: x + 20, y: y + 224 }) + ` ${paint("foreground")}/>`);
  out.push(text("sans400", "Onest 400, regular", 15, { x: x + 20, y: y + 244 }) + ` ${paint("muted-foreground")}/>`);
  out.push(
    text("mono400", "JetBrains Mono 400 const ok = true", 12, { x: x + 20, y: y + 262 }) + ` ${paint("foreground")}/>`,
  );
  return out.join("\n");
}

type RenderDeps = {
  theme: Theme;
  color: Resolver;
  inBand: (theme: Theme, mode: "dark" | "light", band: string) => Tokens;
  svgPaint: Paint;
  toHex: (rgb: Rgb) => string;
  Resvg: new (svg: string, options: unknown) => { render(): { asPng(): Buffer } };
  fontFiles: string[];
  outlineFonts: Record<string, OutlinedFont>;
};

export function render({
  theme,
  color,
  inBand,
  svgPaint,
  toHex,
  Resvg,
  fontFiles,
  outlineFonts,
}: RenderDeps): Record<string, string | Buffer> {
  const { width: W, height: H } = settings;
  const dark = theme.dark;
  const light = theme.light;
  const panelW = 568;
  const panelH = 268;
  const deps: PanelDeps = { color, svgPaint, toHex, outlineFonts };
  const head = (font: FontKey, str: string, size: number, x: number, y: number) => {
    const found = outlineFonts[file[font]];
    if (!found) throw new Error(`Missing outlined font ${file[font]}`);
    const path = found.getPath(str, 0, 0, size, { kerning: true });
    return `<path transform="translate(${(x - path.getBoundingBox().x1).toFixed(2)} ${y.toFixed(2)})" d="${path.toPathData(2)}"`;
  };

  const body = [
    `<rect x="0" y="0" width="${W}" height="${H}" ${svgPaint(color(dark, "background"), "fill")}/>`,
    head("sans600", "hmziq · render test", 26, 24, 52) + ` ${svgPaint(color(dark, "foreground"))}/>`,
    head(
      "mono400",
      "alpha kept out of the hex · bands resolved from theme.css · static fonts in the renderer",
      12,
      24,
      76,
    ) + ` ${svgPaint(color(dark, "muted-foreground"))}/>`,
    panel(dark, { x: 24, y: 104, w: panelW, h: panelH, label: "dark page" }, deps),
    panel(light, { x: 608, y: 104, w: panelW, h: panelH, label: "light page" }, deps),
    panel(
      inBand(theme, "dark", "band-orange"),
      { x: 24, y: 388, w: panelW, h: panelH, label: "band-orange · dark" },
      deps,
    ),
    panel(
      inBand(theme, "light", "band-orange"),
      { x: 608, y: 388, w: panelW, h: panelH, label: "band-orange · light" },
      deps,
    ),
    `<line x1="24" y1="680" x2="${W - 24}" y2="680" ${svgPaint(color(dark, "line"), "stroke")} stroke-width="1"/>`,
    head("mono400", "fonts: onest 400 500 600 · jetbrains mono 400 (assets/fonts)", 11, 24, 706) +
      ` ${svgPaint(color(dark, "muted-foreground"))}/>`,
    head(
      "mono400",
      "every color resolved from packages/brand-core/theme.css · rendered with @resvg/resvg-js",
      11,
      24,
      730,
    ) + ` ${svgPaint(color(dark, "muted-foreground"))}/>`,
  ].join("\n");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">\n${body}\n</svg>\n`;
  const png = new Resvg(svg, {
    font: { fontFiles, loadSystemFonts: false, defaultFontFamily: "Onest" },
  })
    .render()
    .asPng();

  return { "test-card.svg": svg, "test-card.png": png };
}
