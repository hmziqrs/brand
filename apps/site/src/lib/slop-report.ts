import { join, relative } from "node:path";
import { allRules, checkSource } from "@hmziqrs/brand-check";
import { root } from "./repo-root.ts";

export const slopFixture = join(root, "apps/site/fixtures/slop");

const findings = await checkSource([slopFixture], { cwd: slopFixture });
const [first] = findings;
if (!first) throw new Error("apps/site/fixtures/slop has no findings, so the home page has no linter output to show.");

const messages = new Map<string, Set<string>>();
const counts = new Map<string, number>();
for (const { rule, message } of findings) {
  messages.set(rule, (messages.get(rule) ?? new Set()).add(message));
  counts.set(rule, (counts.get(rule) ?? 0) + 1);
}
const byRule = [...counts].map(([rule, count]) => `${rule} ${count}`).join(", ");

export const ruleCount = allRules.length;

export const slopReport = {
  file: relative(slopFixture, first.file),
  rows: findings.map(({ line, rule, snippet, message }) => ({
    line: String(line).padStart(5),
    text: `${rule.padEnd(8)}  ${snippet}`,
    detail: (messages.get(rule)?.size ?? 0) > 1 ? `  (${message})` : "",
  })),
  summary: `${findings.length} errors, 0 warnings (${byRule}) in 1 file (source: src).`,
};
