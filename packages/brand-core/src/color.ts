export type Rgb = [number, number, number];
type Lab = [number, number, number];
export type Color = { rgb: Rgb; alpha: number };
export type Mode = "dark" | "light";
export type Tokens = Record<string, string>;
export type Band = string;
export type Theme = Record<Mode, Tokens> & { glass: Tokens; bands: Record<Band, Tokens> };

export const hues = ["red", "orange", "yellow", "green", "teal", "blue", "purple", "pink"] as const;
export type Hue = (typeof hues)[number];

export const hueUses: Record<Hue, { role?: string; use: string }> = {
  red: { role: "destructive", use: "Errors, and buttons that delete things." },
  orange: { role: "brand", use: "The brand, and the orange data hue: fills, marks and charts." },
  yellow: { role: "warning", use: "Warnings and work in progress." },
  green: { role: "success", use: "Done, shipped, available, saved." },
  teal: { use: "Categories and charts." },
  blue: { role: "info", use: "Tips and information. Function names in code." },
  purple: { use: "Categories and charts. Numbers in code." },
  pink: { use: "Categories and charts." },
};

export const softAlpha: Record<Mode, number> = { light: 0.1, dark: 0.2 };

const oklch = /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)\s*(?:\/\s*([\d.]+)(%?))?\s*\)$/;

function oklchToLab(l: number, c: number, h: number): Lab {
  return [l, c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)];
}

function toSrgb(v: number): number {
  const x = Math.min(1, Math.max(0, v));
  return x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
}

function labToRgb([l, a, b]: Lab): Rgb {
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    toSrgb(4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_),
    toSrgb(-1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_),
    toSrgb(-0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_),
  ];
}

const parseColorCache = new Map<string, Color | null>();
const styleRulesCache = new Map<string, Rule[]>();
const readThemeCache = new Map<string, Theme>();

export function parseColor(value: string): Color | null {
  const v = value.trim();
  const cached = parseColorCache.get(v);
  if (cached !== undefined) return cached;
  let result: Color | null = null;
  const ok = v.match(oklch);
  if (ok) {
    const l = Number(ok[1]) / (ok[2] ? 100 : 1);
    const alpha = ok[5] === undefined ? 1 : Number(ok[5]) / (ok[6] ? 100 : 1);
    result = { rgb: labToRgb(oklchToLab(l, Number(ok[3]), Number(ok[4]))), alpha };
  } else {
    const hex = v.match(/^#([0-9a-f]{6})$/i);
    if (hex?.[1]) {
      const n = parseInt(hex[1], 16);
      result = { rgb: [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255], alpha: 1 };
    }
  }
  if (parseColorCache.size >= 256) parseColorCache.clear();
  parseColorCache.set(v, result);
  return result;
}

export function over(top: Color, bottom: Rgb): Rgb {
  const a = top.alpha;
  const b = 1 - a;
  return [top.rgb[0] * a + bottom[0] * b, top.rgb[1] * a + bottom[1] * b, top.rgb[2] * a + bottom[2] * b];
}

function luminance([r, g, b]: Rgb) {
  const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function contrast(a: Rgb, b: Rgb) {
  const la = luminance(a);
  const lb = luminance(b);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

export function toHex(rgb: Rgb) {
  return (
    "#" +
    rgb
      .map((v) =>
        Math.round(v * 255)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
      .toUpperCase()
  );
}

export function svgPaint(c: Color, as: "fill" | "stroke" = "fill"): string {
  const hex = toHex(c.rgb);
  if (c.alpha >= 1) return `${as}="${hex}"`;
  return `${as}="${hex}" ${as}-opacity="${Number(c.alpha.toFixed(3))}"`;
}

function applyDecls(body: string, targets: Tokens[]) {
  for (const decl of body.split(";")) {
    const m = decl.match(/^\s*(--[\w-]+)\s*:\s*([\s\S]+?)\s*$/);
    const prop = m?.[1];
    const val = m?.[2];
    if (!prop || val === undefined) continue;
    for (const target of targets) target[prop] = val;
  }
}

type Rule = { selectors: string[]; body: string };

const containers = /^@(?:layer|media|supports|container)\b/;

function stripBlocks(content: string): string {
  let body = content;
  let previous = "";
  while (body !== previous) {
    previous = body;
    body = body.replace(/[^{};]*\{[^{}]*\}/g, "");
  }
  return body;
}

function styleRules(css: string): Rule[] {
  const hit = styleRulesCache.get(css);
  if (hit) return hit;
  const source = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const rules: Rule[] = [];
  let i = 0;
  while (i < source.length) {
    const open = source.indexOf("{", i);
    if (open === -1) break;
    const stop = source.indexOf(";", i);
    if (stop !== -1 && stop < open) {
      i = stop + 1;
      continue;
    }
    let depth = 1;
    let j = open + 1;
    while (j < source.length && depth > 0) {
      if (source[j] === "{") depth++;
      if (source[j] === "}") depth--;
      j++;
    }
    const content = source.slice(open + 1, depth === 0 ? j - 1 : j);
    const head = source.slice(i, open).trim();
    i = j;
    if (containers.test(head)) rules.push(...styleRules(content));
    else if (head && !head.startsWith("@"))
      rules.push({ selectors: head.split(",").map((s) => s.trim()), body: stripBlocks(content) });
  }
  if (styleRulesCache.size >= 16) styleRulesCache.clear();
  styleRulesCache.set(css, rules);
  return rules;
}

export function readTheme(css: string): Theme {
  const hit = readThemeCache.get(css);
  if (hit) return hit;
  const light: Tokens = {};
  const dark: Tokens = {};
  const glass: Tokens = {};
  const bands: Record<Band, Tokens> = {};
  for (const { selectors, body } of styleRules(css)) {
    const targets = new Set<Tokens>();
    for (const selector of selectors) {
      if (selector === ":root") {
        targets.add(light).add(dark).add(glass);
      } else if (selector === ".light") {
        targets.add(light);
      } else if (selector === ".dark" || selector === ":root.dark") {
        targets.add(dark).add(glass);
      } else if (selector === '[data-variant="glass-dark"]') {
        targets.add(glass);
      } else if (/^\.band-[\w-]+$/.test(selector)) {
        targets.add((bands[selector.slice(1)] ??= {}));
      }
    }
    if (targets.size) applyDecls(body, [...targets]);
  }
  const theme: Theme = { light, dark, glass, bands };
  if (readThemeCache.size >= 16) readThemeCache.clear();
  readThemeCache.set(css, theme);
  return theme;
}

export function inBand(theme: Theme, mode: Mode, band: Band): Tokens {
  const overrides = theme.bands[band];
  if (!overrides) throw new Error(`theme.css has no .${band} rule`);
  return { ...theme[mode], ...overrides };
}

export function sameElement(css: string, classes: readonly string[]): Tokens {
  const mode: Mode = classes.includes("dark") || classes.includes("glass-dark") ? "dark" : "light";
  const tokens = { ...readTheme(css)[mode] };
  for (const { selectors, body } of styleRules(css)) {
    const matches = selectors.some((selector) => {
      if (selector === ".light") return classes.includes("light");
      if (selector === ".dark") return classes.includes("dark");
      if (selector === '[data-variant="glass-dark"]') return classes.includes("glass-dark");
      return /^\.band-[\w-]+$/.test(selector) && classes.includes(selector.slice(1));
    });
    if (matches) applyDecls(body, [tokens]);
  }
  return tokens;
}

export function resolve(tokens: Tokens, name: string, seen = new Set<string>()): string {
  const key = name.startsWith("--") ? name : `--${name}`;
  const value = tokens[key];
  if (value === undefined) throw new Error(`theme.css has no ${key}`);
  if (seen.has(key)) throw new Error(`theme.css: ${key} refers to itself`);
  seen.add(key);
  const ref = value.match(/^var\(\s*(--[\w-]+)\s*(?:,[^)]*)?\)$/);
  return ref?.[1] ? resolve(tokens, ref[1], seen) : value;
}

function lab(tokens: Tokens, name: string): Lab {
  const value = resolve(tokens, name);
  const ok = value.match(oklch);
  if (!ok) throw new Error(`Can't mix --${name}: ${value}`);
  return oklchToLab(Number(ok[1]) / (ok[2] ? 100 : 1), Number(ok[3]), Number(ok[4]));
}

const mix = /^color-mix\(\s*in oklab\s*,\s*var\((--[\w-]+)\)\s+([\d.]+)%\s*,\s*(?:var\((--[\w-]+)\)|transparent)\s*\)$/;

export function color(tokens: Tokens, name: string): Color {
  const value = resolve(tokens, name);
  const m = value.match(mix);
  if (m?.[1] && m[2]) {
    const t = Number(m[2]) / 100;
    if (!m[3]) {
      const top = color(tokens, m[1]);
      return { rgb: top.rgb, alpha: top.alpha * t };
    }
    const a = lab(tokens, m[1]);
    const b = lab(tokens, m[3]);
    return {
      rgb: labToRgb([a[0] * t + b[0] * (1 - t), a[1] * t + b[1] * (1 - t), a[2] * t + b[2] * (1 - t)]),
      alpha: 1,
    };
  }
  const parsed = parseColor(value);
  if (!parsed) throw new Error(`Can't read --${name}: ${value}`);
  return parsed;
}

export type Pair = {
  group: "Text" | "Brand" | "Colors" | "Code" | "Lines";
  label: string;
  fg: string;
  bg: string;
  soft?: boolean;
  fill?: string;
  min: number;
  brand?: boolean;
};

const title = (s: string) => s.slice(0, 1).toUpperCase() + s.slice(1);

export const solidInk = {
  red: "background",
  orange: "on-orange",
  brand: "on-brand",
  yellow: "background",
  green: "background",
  teal: "background",
  blue: "background",
  purple: "background",
  pink: "background",
  success: "background",
  warning: "background",
  info: "background",
  destructive: "background",
} as const;

export const pairs: Pair[] = [
  { group: "Text", label: "Body text on the page", fg: "foreground", bg: "background", min: 4.5 },
  { group: "Text", label: "Secondary text on the page", fg: "muted-foreground", bg: "background", min: 4.5 },
  { group: "Text", label: "Secondary text on a card", fg: "muted-foreground", bg: "card", min: 4.5 },
  { group: "Text", label: "Secondary text on a muted surface", fg: "muted-foreground", bg: "muted", min: 4.5 },
  { group: "Brand", label: "Button text on brand", fg: "on-brand", bg: "brand", min: 4.5 },
  { group: "Brand", label: "Brand links on the page", fg: "brand-ink", bg: "background", min: 4.5, brand: true },
  { group: "Brand", label: "Brand text on a card", fg: "brand-ink", bg: "card", min: 4.5, brand: true },
  {
    group: "Brand",
    label: "Brand headline words (large text)",
    fg: "brand-display",
    bg: "background",
    min: 3,
    brand: true,
  },
  { group: "Brand", label: "Focus ring on the page", fg: "ring", bg: "background", min: 3, brand: true },
  { group: "Brand", label: "Text on the brand band", fg: "on-brand", bg: "brand", min: 4.5 },
  { group: "Brand", label: "Code and hover on the brand band", fg: "on-brand", bg: "band-brand-muted", min: 4.5 },
  { group: "Text", label: "Text on a gray band", fg: "foreground", bg: "band", min: 4.5 },
  { group: "Text", label: "Secondary text on a gray band", fg: "muted-foreground", bg: "band", min: 4.5 },
  ...hues.flatMap((hue): Pair[] => [
    {
      group: "Colors",
      label: `${title(hue)} text on a card`,
      fg: hue === "orange" ? "orange-ink" : hue,
      bg: "card",
      min: 4.5,
      brand: hue === "orange",
    },
    {
      group: "Colors",
      label: `${title(hue)} text on its soft fill`,
      fg: hue === "orange" ? "orange-ink" : hue,
      bg: "card",
      soft: true,
      fill: hue,
      min: 4.5,
      brand: hue === "orange",
    },
  ]),
  ...Object.entries(solidInk).map(([tone, ink]): Pair => ({
    group: "Colors",
    label: `${title(tone)} solid Tag fill`,
    fg: ink,
    bg: tone,
    min: 4.5,
  })),
  { group: "Colors", label: "Error text on its soft fill", fg: "destructive", bg: "card", soft: true, min: 4.5 },
  ...Object.entries({
    keyword: "Code keywords",
    function: "Code function and type names",
    string: "Code strings",
    constant: "Code numbers and constants",
    comment: "Code comments",
    punctuation: "Code punctuation",
  }).map(([token, label]): Pair => ({
    group: "Code",
    label,
    fg: `code-token-${token}`,
    bg: "code-background",
    min: 4.5,
    brand: token === "keyword",
  })),
];

export const kitPairs: Pair[] = [
  { group: "Colors", label: "Error fill text (kit)", fg: "error-foreground", bg: "error", min: 4.5 },
  { group: "Colors", label: "Success fill text (kit)", fg: "success-foreground", bg: "success", min: 4.5 },
  { group: "Colors", label: "Warning fill text (kit)", fg: "warning-foreground", bg: "warning", min: 4.5 },
  { group: "Colors", label: "Info fill text (kit)", fg: "info-foreground", bg: "info", min: 4.5 },
];

export type Result = Pair & { ratio: Record<Mode, number>; pass: boolean; waived: boolean };

const sameRgb = ([r1, g1, b1]: Rgb, [r2, g2, b2]: Rgb): boolean =>
  Math.abs(r1 - r2) < 1e-6 && Math.abs(g1 - g2) < 1e-6 && Math.abs(b1 - b2) < 1e-6;

function drawnInBrand(tokens: Tokens, pair: Pair): boolean {
  if (pair.brand !== true) return false;
  try {
    const ink = color(tokens, pair.fg);
    const brand = color(tokens, "brand");
    return ink.alpha === 1 && brand.alpha === 1 && sameRgb(ink.rgb, brand.rgb);
  } catch {
    return false;
  }
}

export function measure(css: string, list: readonly Pair[] = pairs): Result[] {
  const theme = readTheme(css);
  return list.map((pair) => {
    const ratio: Record<Mode, number> = { dark: 0, light: 0 };
    for (const mode of ["dark", "light"] as const) {
      const tokens = theme[mode];
      const page = color(tokens, "background").rgb;
      const bg = over(color(tokens, pair.bg), page);
      const fg = color(tokens, pair.fg);
      const fill = pair.fill ? color(tokens, pair.fill) : fg;
      const surface = pair.soft ? over({ rgb: fill.rgb, alpha: softAlpha[mode] }, bg) : bg;
      ratio[mode] = contrast(over(fg, surface), surface);
    }
    const waived = drawnInBrand(theme.light, pair);
    return { ...pair, ratio, pass: ratio.dark >= pair.min && (waived || ratio.light >= pair.min), waived };
  });
}

export type LightWaiver = { label: string; fg: string; bg: string };

export function lightWaivers(css: string, list: readonly Pair[] = [...pairs, ...kitPairs]): LightWaiver[] {
  const tokens = readTheme(css).light;
  const page = color(tokens, "background").rgb;
  return list
    .filter((pair) => drawnInBrand(tokens, pair))
    .map((pair) => {
      const bg = over(color(tokens, pair.bg), page);
      const fg = color(tokens, pair.fg);
      const fill = pair.fill ? color(tokens, pair.fill) : fg;
      const surface = pair.soft ? over({ rgb: fill.rgb, alpha: softAlpha.light }, bg) : bg;
      return { label: pair.label, fg: toHex(over(fg, surface)), bg: toHex(surface) };
    });
}

const colorFunction = /^(?:color-mix|oklch|oklab|lch|lab|rgb|rgba|hsl|hsla)\(/;

const isColor = (tokens: Tokens, name: string): boolean => {
  try {
    const value = resolve(tokens, name);
    return parseColor(value) !== null || colorFunction.test(value);
  } catch {
    return false;
  }
};

function declaredBy(rules: Rule[], selector: string): Set<string> {
  const names = new Set<string>();
  for (const rule of rules) {
    if (!rule.selectors.includes(selector)) continue;
    for (const decl of rule.body.split(";")) {
      const name = decl.match(/^\s*(--[\w-]+)\s*:/)?.[1];
      if (name) names.add(name);
    }
  }
  return names;
}

const squish = (value: string) => value.replace(/\s+/g, " ").trim();

export function themeParity(css: string, allow: readonly string[] = ["--elevation-overlay"]): string[] {
  const rules = styleRules(css);
  const theme = readTheme(css);
  const scopes: [string, Set<string>][] = [
    [".light", declaredBy(rules, ".light")],
    [".dark", declaredBy(rules, ".dark")],
    ['[data-variant="glass-dark"]', declaredBy(rules, '[data-variant="glass-dark"]')],
  ];
  const problems: string[] = [];
  for (const [name, raw] of Object.entries(theme.dark)) {
    const dark = squish(raw);
    const lightValue = theme.light[name];
    if (lightValue === undefined) {
      problems.push(`${name} is set for dark but never for light`);
    } else if (squish(lightValue) !== dark) {
      const light = squish(lightValue);
      const bothColors = isColor(theme.light, name) && isColor(theme.dark, name);
      if (!allow.includes(name) && !bothColors) {
        problems.push(
          `${name} differs between light (${light}) and dark (${dark}); only colors may change with the theme`,
        );
      }
      const missing = scopes.filter(([, declared]) => !declared.has(name)).map(([label]) => label);
      if (missing.length)
        problems.push(`${name} changes with the theme but is not declared under ${missing.join(", ")}`);
    }
    const glass = theme.glass[name];
    if (glass === undefined || squish(glass) !== dark) problems.push(`${name} differs between dark and glass-dark`);
  }
  return [...new Set(problems)].sort();
}
