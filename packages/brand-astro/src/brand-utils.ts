import { brandCnConfig, mergeStyle, styleText, type BrandCnTokens } from "@hmziqrs/brand-core/brand-utils";
import { createCn } from "cn/config";

export { mergeStyle, styleText, type BrandCnTokens };

type BrandCn = ReturnType<typeof createCn>;

let brandCn: BrandCn = createCn(brandCnConfig({}));

export const cn: BrandCn = (...inputs) => brandCn(...inputs);

export function setBrandCn(tokens: BrandCnTokens): void {
  brandCn = createCn(brandCnConfig(tokens));
}

export type AstroPiece = (_props: Record<string, unknown>) => unknown;

const pageIds: WeakMap<object, Map<string, number>> = new WeakMap();

export function pageId(locals: object, prefix: string): string {
  const counts = pageIds.get(locals) ?? new Map<string, number>();
  pageIds.set(locals, counts);
  const next = (counts.get(prefix) ?? 0) + 1;
  counts.set(prefix, next);
  return `${prefix}-${next}`;
}
