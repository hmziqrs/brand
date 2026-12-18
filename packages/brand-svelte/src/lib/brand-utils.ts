import { brandCnConfig, styleText, type BrandCnTokens } from "@hmziqrs/brand-core/brand-utils";
import { createCn } from "cn/config";
import type { Attachment } from "svelte/attachments";

export { styleText, type BrandCnTokens };

type BrandCn = ReturnType<typeof createCn>;

let brandCn: BrandCn = createCn(brandCnConfig({}));

export const cn: BrandCn = (...inputs) => brandCn(...inputs);

export function setBrandCn(tokens: BrandCnTokens): void {
  brandCn = createCn(brandCnConfig(tokens));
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
