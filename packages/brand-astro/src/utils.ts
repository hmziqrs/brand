import { typeSizes } from "@hmziqrs/brand-core/recipes";
import { createCn } from "cn/config";

export const cn = createCn({ extend: { theme: { text: [...typeSizes] } } });

export type AstroPiece = (_props: Record<string, unknown>) => unknown;

const pageIds: WeakMap<object, Map<string, number>> = new WeakMap();

export function pageId(locals: object, prefix: string): string {
  const counts = pageIds.get(locals) ?? new Map<string, number>();
  pageIds.set(locals, counts);
  const next = (counts.get(prefix) ?? 0) + 1;
  counts.set(prefix, next);
  return `${prefix}-${next}`;
}

export function styleText(style: string | Record<string, string | undefined> | undefined): string | undefined {
  if (!style) return undefined;
  if (typeof style === "string") return style || undefined;
  const text = Object.entries(style)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(
      ([name, value]) =>
        `${name.startsWith("--") ? name : name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}: ${value};`,
    )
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
