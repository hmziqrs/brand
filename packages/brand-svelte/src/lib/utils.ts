import { typeSizes } from "@hmziqrs/brand-core/recipes";
import { createCn } from "cn/config";
import type { Attachment } from "svelte/attachments";

export const cn = createCn({ extend: { theme: { text: [...typeSizes] } } });

export type WithoutChild<T> = T extends { child?: unknown } ? Omit<T, "child"> : T;
export type WithoutChildren<T> = T extends { children?: unknown } ? Omit<T, "children"> : T;
export type WithoutChildrenOrChild<T> = WithoutChildren<WithoutChild<T>>;
export type WithElementRef<T, U extends HTMLElement = HTMLElement> = T & { ref?: U | null };

export const delegateClicks =
  (handler: (event: MouseEvent) => void): Attachment<HTMLElement> =>
  (node) => {
    node.addEventListener("click", handler);
    return () => node.removeEventListener("click", handler);
  };

export function styleText(style: Record<string, string | undefined> | string | null | undefined): string | undefined {
  if (!style) return undefined;
  if (typeof style === "string") return style;
  const kebab = (name: string) =>
    name.startsWith("--") ? name : name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
  const text = Object.entries(style)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(([name, value]) => `${kebab(name)}: ${value};`)
    .join(" ");
  return text || undefined;
}
