import { readFileSync } from "node:fs";
import { join } from "node:path";
import basePreset from "../../oxlint.js";
import typeAwarePreset from "../../oxlint/type-aware.js";
import { brandCheckRoot } from "./tools.ts";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const tomlKey = (key: string): string => (/^[A-Za-z0-9_-]+$/.test(key) ? key : JSON.stringify(key));

function tomlValue(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(tomlValue).join(", ")}]`;
  if (isRecord(value)) {
    const entries = Object.entries(value).map(([key, item]) => `${tomlKey(key)} = ${tomlValue(item)}`);
    return `{ ${entries.join(", ")} }`;
  }
  return JSON.stringify(value);
}

const LINE_WIDTH = 120;

function tomlLine(key: string, value: unknown): string {
  const line = `${tomlKey(key)} = ${tomlValue(value)}`;
  if (line.length <= LINE_WIDTH || !Array.isArray(value)) return line;
  return [`${tomlKey(key)} = [`, ...value.map((item) => `  ${tomlValue(item)},`), "]"].join("\n");
}

const ignoreLines = (patterns: readonly unknown[]): string[] =>
  patterns.length === 0 ? [] : ["ignorePatterns = [", ...patterns.map((item) => `  ${tomlValue(item)},`), "]"];

function formatFmtSection(oxfmt: Record<string, unknown>): string {
  const lines = ["[fmt]"];
  for (const [key, value] of Object.entries(oxfmt)) {
    if (key === "ignorePatterns" && Array.isArray(value)) {
      lines.push(...ignoreLines(value));
    } else {
      lines.push(tomlLine(key, value));
    }
  }
  return lines.join("\n");
}

function formatLintOverrides(overrides: unknown): string[] {
  if (!Array.isArray(overrides)) return [];
  const blocks: string[] = [];
  for (const entry of overrides) {
    if (!isRecord(entry)) continue;
    const lines = ["[[lint.overrides]]", tomlLine("files", entry.files)];
    if (isRecord(entry.rules)) {
      lines.push("[lint.overrides.rules]");
      for (const [key, value] of Object.entries(entry.rules)) {
        lines.push(tomlLine(key, value));
      }
    }
    blocks.push(lines.join("\n"));
  }
  return blocks;
}

function lintSections(kept: readonly string[]): string[] {
  const rules: Record<string, unknown> = {
    ...(isRecord(basePreset.rules) ? basePreset.rules : {}),
    ...(isRecord(typeAwarePreset.rules) ? typeAwarePreset.rules : {}),
  };
  const categories = ["correctness", "suspicious", "pedantic", "perf", "style", "restriction", "nursery"];
  return [
    ["[lint]", "typeAware = true", "denyWarnings = true", ...ignoreLines(kept)].join("\n"),
    ["[lint.categories]", ...categories.map((name) => `${name} = "off"`)].join("\n"),
    ["[lint.rules]", ...Object.entries(rules).map(([key, value]) => tomlLine(key, value))].join("\n"),
    ...formatLintOverrides(basePreset.overrides),
  ];
}

const document = (sections: readonly string[]): string => `${sections.join("\n\n")}\n`;

export const lintBunfig = (): string => document(lintSections([]));

export function bunfigContent(previous = ""): string {
  const preset = JSON.parse(readFileSync(join(brandCheckRoot(import.meta.url), "oxfmt.json"), "utf8")) as Record<
    string,
    unknown
  >;
  const standard = Array.isArray(preset.ignorePatterns) ? preset.ignorePatterns.map(String) : [];
  const ignorePatterns = [...new Set([...standard, ...ignoredBy(previous, "fmt")])];
  return document([formatFmtSection({ ...preset, ignorePatterns }), ...lintSections(ignoredBy(previous, "lint"))]);
}

export const bunfigLintHeader = /^\s*\[lint\]/m;

export const bunfigLintOrFmtHeader = /^\s*\[{1,2}(?:fmt|lint)(?:\.|\])/m;

export function stripBunfigLintAndFmt(text: string): string {
  const sections: string[] = [];
  let current: string[] = [];
  let skip = false;
  for (const line of text.split(/\r?\n/)) {
    if (/^\s*\[{1,2}[^[\]]+\]{1,2}\s*$/.test(line)) {
      if (current.length > 0 && !skip) sections.push(current.join("\n"));
      current = [line];
      skip = bunfigLintOrFmtHeader.test(line);
      continue;
    }
    current.push(line);
  }
  if (current.length > 0 && !skip) sections.push(current.join("\n"));
  return sections.join("\n").trimEnd();
}

function ignoredBy(bunfig: string, section: "fmt" | "lint"): string[] {
  const body = bunfig.split(/^(?=\s*\[)/m).find((part) => part.trimStart().startsWith(`[${section}]`)) ?? "";
  const list = /^[ \t]*ignorePatterns[ \t]*=[ \t]*\[([\s\S]*?)\][ \t]*(?:#.*)?$/m.exec(body)?.[1] ?? "";
  return [...list.matchAll(/"((?:[^"\\]|\\.)*)"|'([^']*)'/g)].map(([, basic, literal = ""]) =>
    basic === undefined ? literal : String(JSON.parse(`"${basic}"`)),
  );
}
