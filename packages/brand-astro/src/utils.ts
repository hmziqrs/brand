import { typeSizes } from "@hmziq/brand-core/recipes";
import { createCn } from "cn/config";

/**
 * Joins and merges class names. Knows the brand's named font sizes
 * (`text-display`, `text-title`, ...) so a `text-<color>` next to one
 * doesn't drop it.
 */
export const cn = createCn({ extend: { theme: { text: [...typeSizes] } } });

/** Any `.astro` component passed in as a prop: a Lucide icon, a small piece. */
export type AstroPiece = (_props: Record<string, unknown>) => unknown;

export function styleText(style: string | Record<string, string | undefined> | undefined): string | undefined {
  if (!style) return undefined;
  if (typeof style === "string") return style || undefined;
  const text = Object.entries(style)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(([name, value]) => `${name.startsWith("--") ? name : name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}: ${value};`)
    .join(" ");
  return text || undefined;
}

/** Merges the page's own `style` after the base: objects merge key over key, strings append. */
export function mergeStyle(base: Record<string, string | undefined>, style: string | Record<string, string | undefined> | undefined): string | undefined {
  if (!style) return styleText(base);
  if (typeof style === "string") return [styleText(base), style].filter(Boolean).join(" ");
  return styleText({ ...base, ...style });
}
