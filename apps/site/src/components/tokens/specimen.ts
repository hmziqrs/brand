import paletteCss from "@hmziqrs/brand-core/palette.css?raw";
import systemCss from "@hmziqrs/brand-core/system.css?raw";
import { brandScale, type TokenKind } from "#src/lib/type-usage.ts";

const themeCss = `${paletteCss}\n${systemCss}`;

const themeVar = (name: string): string | undefined => themeCss.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1].trim();

const namedSizes: Record<string, [string, string]> = {
  xs: ["0.75rem", "1.333"],
  sm: ["0.875rem", "1.429"],
  base: ["1rem", "1.5"],
  lg: ["1.125rem", "1.556"],
  xl: ["1.25rem", "1.4"],
  "2xl": ["1.5rem", "1.333"],
  "3xl": ["1.875rem", "1.2"],
  "4xl": ["2.25rem", "1.111"],
  "5xl": ["3rem", "1"],
  "6xl": ["3.75rem", "1"],
  "7xl": ["4.5rem", "1"],
  "8xl": ["6rem", "1"],
  "9xl": ["8rem", "1"],
};
const namedWeights: Record<string, string> = {
  thin: "100",
  extralight: "200",
  light: "var(--font-weight-light)",
  normal: "var(--font-weight-normal)",
  medium: "var(--font-weight-medium)",
  semibold: "var(--font-weight-semibold)",
  bold: "700",
  extrabold: "800",
  black: "900",
};
const namedTracking: Record<string, string> = {
  tighter: "-0.05em",
  tight: "-0.025em",
  normal: "0em",
  wide: "0.025em",
  wider: "0.05em",
  widest: "0.1em",
};
const namedLeading: Record<string, string> = {
  none: "1",
  tight: "1.25",
  snug: "1.375",
  normal: "1.5",
  relaxed: "1.625",
  loose: "2",
};
const namedFamilies: Record<string, string> = {
  sans: "var(--font-sans)",
  heading: "var(--font-heading)",
  mono: "var(--font-mono)",
  serif: 'ui-serif, Georgia, Cambria, "Times New Roman", serif',
};

export const scaleOrder: Record<TokenKind, string[]> = brandScale;

const arbitrary = (token: string): string | undefined => {
  const bracket = token.match(/-\[(.+)\]$/);
  if (bracket) return bracket[1].replace(/^[a-z-]+:/, "").replace(/_/g, " ");
  const paren = token.match(/-\((.+)\)$/);
  if (paren) return `var(${paren[1].replace(/^[a-z-]+:/, "")})`;
  return undefined;
};

const clampIn = (value: string): string | undefined => {
  const start = value.indexOf("clamp(");
  if (start < 0) return undefined;
  let depth = 0;
  for (let i = start + 5; i < value.length; i++) {
    if (value[i] === "(") depth++;
    else if (value[i] === ")" && --depth === 0) return value.slice(start, i + 1);
  }
  return undefined;
};

const firstLength = (value: string): string | undefined => value.match(/-?\d*\.?\d+(?:rem|px|em)\b/)?.[0];
const firstNumber = (value: string): string | undefined => value.match(/-?\d*\.?\d+/)?.[0];

const suffix = (token: string, prefix: string): string => token.replace(/^-/, "").slice(prefix.length);

function sizeStyle(token: string, value: string): Record<string, string> {
  const name = suffix(token, "text-");
  const named = namedSizes[name];
  if (named) return { "font-size": named[0], "line-height": named[1] };
  if (themeVar(`text-${name}`)) {
    return {
      "font-size": themeVar(`text-${name}`) ?? clampIn(value) ?? `var(--text-${name})`,
      "line-height": themeVar(`text-${name}--line-height`) ?? "1.1",
      "letter-spacing": themeVar(`text-${name}--letter-spacing`) ?? "0",
    };
  }
  const size = arbitrary(token) ?? clampIn(value) ?? firstLength(value);
  return size ? { "font-size": size, "line-height": "1.15" } : {};
}

function radiusStyle(token: string): Record<string, string> {
  const name = token.replace(/^rounded-?/, "");
  const radius =
    arbitrary(token) ??
    ({ none: "0", full: "9999px" } as Record<string, string>)[name] ??
    `var(--radius-${name || "sm"})`;
  return { "border-radius": radius };
}

function shadowStyle(token: string): Record<string, string> {
  const name = token.replace(/^shadow-?/, "");
  return { "box-shadow": name === "none" ? "none" : (arbitrary(token) ?? `var(--shadow-${name || "sm"})`) };
}

function spacingStyle(token: string): Record<string, string> {
  const length = token.match(/^\[(-?[\d.]+(?:px|rem|em|%))\]$/)?.[1];
  const width =
    token === "px"
      ? "1px"
      : /^\d/.test(token)
        ? `calc(${themeVar("spacing") ?? "0.25rem"} * ${token})`
        : (length ?? "0");
  return { width };
}

function weightStyle(token: string, value: string): Record<string, string> {
  const weight = namedWeights[suffix(token, "font-")] ?? arbitrary(token) ?? firstNumber(value);
  return weight ? { "font-weight": weight } : {};
}

function trackingStyle(token: string, value: string): Record<string, string> {
  const name = suffix(token, "tracking-");
  const sign = token.startsWith("-") ? "-" : "";
  const tracking = namedTracking[name] ?? arbitrary(token) ?? firstLength(value) ?? `var(--tracking-${name})`;
  return { "letter-spacing": sign ? `calc(-1 * ${tracking})` : tracking };
}

function leadingStyle(token: string, value: string): Record<string, string> {
  const name = suffix(token, "leading-");
  const leading =
    namedLeading[name] ??
    (/^\d+(?:\.\d+)?$/.test(name) ? `calc(var(--spacing, 0.25rem) * ${name})` : undefined) ??
    arbitrary(token) ??
    firstNumber(value);
  return leading ? { "line-height": leading } : {};
}

function familyStyle(token: string): Record<string, string> {
  const family = namedFamilies[suffix(token, "font-")] ?? arbitrary(token);
  return family ? { "font-family": family } : {};
}

export function styleFor(kind: TokenKind, token: string, value: string): Record<string, string> {
  if (kind === "size") return sizeStyle(token, value);
  if (kind === "radius") return radiusStyle(token);
  if (kind === "shadow") return shadowStyle(token);
  if (kind === "spacing") return spacingStyle(token);
  if (kind === "weight") return weightStyle(token, value);
  if (kind === "tracking") return trackingStyle(token, value);
  if (kind === "leading") return leadingStyle(token, value);
  return familyStyle(token);
}

export function styleText(style: Record<string, string>): string {
  return Object.entries(style)
    .map(([property, value]) => `${property}: ${value}`)
    .join("; ");
}
