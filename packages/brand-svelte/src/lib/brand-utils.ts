import { brandCnConfig, brandCnTables, styleText, type BrandCnTokens } from "@hmziqrs/brand-core/brand-utils";
import { createCn as createConfigCn } from "cn/config";
import { createCn } from "cn/engine";
import type { Attachment } from "svelte/attachments";

export { styleText, type BrandCnTokens };

type BrandCn = ReturnType<typeof createCn>;

const defaultBrandCn: BrandCn = createCn(brandCnTables);

export let cn: BrandCn = defaultBrandCn;

export function setBrandCn(tokens: BrandCnTokens): void {
  const custom = (tokens.text?.length ?? 0) + (tokens.radius?.length ?? 0) + (tokens.shadow?.length ?? 0) > 0;
  cn = custom ? createConfigCn(brandCnConfig(tokens)) : defaultBrandCn;
}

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
