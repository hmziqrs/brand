import type { LineArtKind } from "@hmziq/brand-core/motion/line-art";

/** One billing mode's words sit at the same index in every list: monthly, yearly, lifetime. */
export type PricingTier = {
  name: string;
  tab: string;
  for: string;
  art: LineArtKind;
  amount: string[];
  unit: string[];
  short: string[];
  note: string[];
  cta: string;
  act: string;
  pick?: boolean;
  badge?: string;
  items: string[];
};

export type PricingCell = boolean | string;

export type PricingGroup = { name: string; rows: [string, ...PricingCell[]][] };

export type PricingCompareData = {
  title: string;
  accent: string;
  lede: string;
  corner: string;
  groups: PricingGroup[];
  foot: string;
};

export type PricingFaqData = { title: string; lede?: string; items: { q: string; a: string }[] };

export type PricingHeroData = { title: string; accent: string; lede: string };

export type PricingBilling = { label: string; options: string[] };
