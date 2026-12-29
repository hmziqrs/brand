import { color, readTheme, resolve, type Color, type Mode } from "./color.ts";

export const paletteTokens = [
  "--background",
  "--foreground",
  "--card",
  "--card-foreground",
  "--popover",
  "--popover-foreground",
  "--primary",
  "--primary-foreground",
  "--secondary",
  "--secondary-foreground",
  "--muted",
  "--muted-foreground",
  "--accent",
  "--accent-foreground",
  "--destructive",
  "--border",
  "--input",
  "--ring",
  "--chart-1",
  "--chart-2",
  "--chart-3",
  "--chart-4",
  "--chart-5",
  "--sidebar",
  "--sidebar-foreground",
  "--sidebar-primary",
  "--sidebar-primary-foreground",
  "--sidebar-accent",
  "--sidebar-accent-foreground",
  "--sidebar-border",
  "--sidebar-ring",
  "--red",
  "--orange",
  "--yellow",
  "--yellow-fill",
  "--green",
  "--teal",
  "--blue",
  "--purple",
  "--pink",
  "--band",
  "--on-orange",
  "--highlight",
  "--brand",
  "--on-brand",
  "--brand-ink",
  "--brand-display",
  "--orange-ink",
  "--success",
  "--warning",
  "--info",
  "--code-foreground",
  "--code-background",
  "--code-token-keyword",
  "--code-token-function",
  "--code-token-string",
  "--code-token-string-expression",
  "--code-token-constant",
  "--code-token-parameter",
  "--code-token-comment",
  "--code-token-punctuation",
  "--code-token-link",
  "--code-token-inserted",
  "--code-token-deleted",
  "--code-token-changed",
  "--mark-square",
  "--line",
  "--band-brand-muted",
  "--band-orange-muted",
] as const;

export type PaletteToken = (typeof paletteTokens)[number];

export type PaletteGap = { mode: Mode; tokens: PaletteToken[] };

export function paletteGaps(css: string): PaletteGap[] {
  const theme = readTheme(css);
  return (["light", "dark"] as const)
    .map((mode) => ({ mode, tokens: paletteTokens.filter((token) => theme[mode][token] === undefined) }))
    .filter((gap) => gap.tokens.length > 0);
}

const paletteTokenSet = new Set<string>(paletteTokens);

export function isPaletteToken(name: string): name is PaletteToken {
  return paletteTokenSet.has(name);
}

export function themeToken(css: string, token: PaletteToken, mode: Mode = "dark"): string {
  return resolve(readTheme(css)[mode], token);
}

export function themeColor(css: string, token: PaletteToken, mode: Mode = "dark"): Color {
  return color(readTheme(css)[mode], token);
}
