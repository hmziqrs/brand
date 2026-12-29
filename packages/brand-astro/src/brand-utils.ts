import {
  brandCnConfig,
  brandCnTables,
  mergeStyle,
  styleText,
  type BrandCnTokens,
} from "@hmziqrs/brand-core/brand-utils";
import { createCn as createConfigCn } from "cn/config";
import { createCn } from "cn/engine";

export { mergeStyle, styleText, type BrandCnTokens };

type BrandCn = ReturnType<typeof createCn>;

const defaultBrandCn: BrandCn = createCn(brandCnTables);

export let cn: BrandCn = defaultBrandCn;

export function setBrandCn(tokens: BrandCnTokens): void {
  const custom = (tokens.text?.length ?? 0) + (tokens.radius?.length ?? 0) + (tokens.shadow?.length ?? 0) > 0;
  cn = custom ? createConfigCn(brandCnConfig(tokens)) : defaultBrandCn;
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
