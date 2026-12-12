import type { ContrastReport } from "@hmziqrs/brand-core/contrast";

export type ContrastMeasure = Pick<ContrastReport["results"][number], "label" | "ratio" | "min" | "pass" | "waived">;
export type ContrastMark = "ok" | "waived" | "FAIL";

export function contrastMark(result: ContrastMeasure): ContrastMark {
  if (!result.pass) return "FAIL";
  return result.waived && result.ratio.light < result.min ? "waived" : "ok";
}

export function contrastRows(results: readonly ContrastMeasure[]): string[] {
  const marks = results.map(contrastMark);
  const width = Math.max(4, ...marks.map((mark) => mark.length));
  return results.map(
    (result, index) =>
      `${(marks[index] ?? "").padEnd(width)} ${result.label.padEnd(38)} dark ${result.ratio.dark.toFixed(1).padStart(4)}  light ${result.ratio.light.toFixed(1).padStart(4)}  (min ${result.min})`,
  );
}

export function contrastPassSummary(results: readonly ContrastMeasure[]): string {
  const marks = results.map(contrastMark);
  const both = marks.filter((mark) => mark === "ok").length;
  const waived = marks.filter((mark) => mark === "waived").length;
  if (waived === 0) return `All ${both} pairs pass AA in dark and light.`;
  return `${both} of ${results.length} pairs pass AA in dark and light. ${waived} ${waived === 1 ? "passes" : "pass"} in dark only and ${waived === 1 ? "has" : "have"} a light-mode waiver.`;
}
