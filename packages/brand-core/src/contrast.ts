import { kitPairs, measure, themeParity, type Pair, type Result } from "./color.ts";
import { paletteGaps, type PaletteGap } from "./palette.ts";

export interface ContrastOptions {
  kit?: string;
  palette?: string;
  pairs?: readonly Pair[];
}

export interface ContrastReport {
  results: Result[];
  failed: Result[];
  parity: string[];
  gaps: PaletteGap[];
  pass: boolean;
}

export function contrastReport(css: string, options: ContrastOptions = {}): ContrastReport {
  const combined = options.kit ? `${css}\n${options.kit}` : css;
  const gaps = options.palette === undefined ? [] : paletteGaps(options.palette);
  let results: Result[];
  try {
    results = [...measure(css, options.pairs), ...(options.kit ? measure(combined, kitPairs) : [])];
  } catch (error) {
    if (gaps.length === 0) throw error;
    results = [];
  }
  const failed = results.filter((result) => !result.pass);
  const parity = themeParity(combined);
  return { results, failed, parity, gaps, pass: failed.length === 0 && parity.length === 0 && gaps.length === 0 };
}
