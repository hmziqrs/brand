import { brandCnTables } from "./brand-cn-tables.ts";
import { typeSizes } from "./recipes.ts";

export { brandCnTables };

export type BrandCnTokens = { text?: readonly string[]; radius?: readonly string[]; shadow?: readonly string[] };

const brandRadius = [
  "button",
  "control",
  "control-inner",
  "chip",
  "card",
  "card-inner",
  "overlay",
  "overlay-inner",
  "pill",
];
const brandShadow = ["raised", "overlay"];

export function brandCnConfig(tokens: BrandCnTokens) {
  return {
    extend: {
      theme: {
        text: [...typeSizes, ...(tokens.text ?? [])],
        radius: [...brandRadius, ...(tokens.radius ?? [])],
        shadow: [...brandShadow, ...(tokens.shadow ?? [])],
      },
    },
  };
}

const kebab = (name: string) =>
  name.startsWith("--") ? name : name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

export function styleText(style: Record<string, string | undefined> | string | null | undefined): string | undefined {
  if (!style) return undefined;
  if (typeof style === "string") return style || undefined;
  const text = Object.entries(style)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(([name, value]) => `${kebab(name)}: ${value};`)
    .join(" ");
  return text || undefined;
}

export function mergeStyle(
  base: Record<string, string | undefined>,
  style: string | Record<string, string | undefined> | undefined,
): string | undefined {
  if (!style) return styleText(base);
  if (typeof style === "string") return [styleText(base), style].filter(Boolean).join(" ");
  return styleText({ ...base, ...style });
}
