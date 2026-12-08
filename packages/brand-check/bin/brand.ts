#!/usr/bin/env bun
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { parseArgs } from "node:util";
import { allRules, checkHtml, checkSource, htmlRules, MissingRootError, optInRules, sourceRules } from "../index.ts";
import type { Finding, HtmlRule, Rule, SourceRule } from "../index.ts";

const usage = `Usage: brand check [paths...] [options]

Checks the hmziq brand rules.
  Source rules (${sourceRules.join(", ")}) run on the given paths, default ./src.
  HTML rules (${htmlRules.join(", ")}) run on built pages: --html <dir>, default ./dist when it holds .html files.

Options:
  --rules a,b           only these rules (${allRules.join(", ")}); ${optInRules.join(" and ")} run only when named
  --since <rev>         comments and suppressions report only what is new since this git revision
  --html <dir>          run the HTML rules on this folder of built pages
  --no-html             skip the HTML rules
  --stylesheet <css>    the Tailwind entry stylesheet the classes rule compiles against
  --format text|json    output format, default text
  --warn <rule>         report this rule as a warning, not an error (repeatable, or a,b)
  -h, --help            show this

Config: package.json "brand": { "check": { "exempt": ["globs"], "warn": ["rules"], "stylesheet": "src/styles/app.css" } }
Exit 1 when any finding is an error.`;

type Format = "text" | "json";
type RunPlan = {
  kind: "run";
  cwd: string;
  exempt: readonly string[];
  warn: ReadonlySet<string>;
  srcRules: readonly SourceRule[];
  pageRules: readonly HtmlRule[];
  paths: readonly string[];
  htmlDir: string | undefined;
  stylesheet: readonly string[];
  format: Format;
  since: string | undefined;
};
type Plan = { kind: "exit"; code: number; stream: "out" | "err"; text: string } | RunPlan;
type Config = { exempt: string[]; warn: string[]; stylesheet: string[] };
type Levelled = Finding & { level: "warning" | "error" };

const stop = (code: number, text: string, stream: "out" | "err" = "err"): Plan => ({ kind: "exit", code, stream, text });
const csv = (values: readonly string[] | undefined): string[] =>
  (values ?? []).flatMap((v) => v.split(",").map((s) => s.trim()).filter((s) => s !== ""));
const isRule = (value: string): value is Rule => allRules.some((rule) => rule === value);
const show = (cwd: string, file: string): string => {
  const rel = relative(cwd, file);
  return rel !== "" && !rel.startsWith("..") ? rel : file;
};

function holdsHtml(dir: string): boolean {
  if (!existsSync(dir) || !statSync(dir).isDirectory()) return false;
  return readdirSync(dir, { withFileTypes: true }).some((e) =>
    e.isDirectory() ? !e.name.startsWith(".") && e.name !== "node_modules" && holdsHtml(join(dir, e.name)) : e.name.endsWith(".html"),
  );
}

const prop = (obj: unknown, key: string): unknown => (typeof obj === "object" && obj !== null && key in obj ? Reflect.get(obj, key) : null);
function toStrings(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(String);
  return typeof v === "string" ? [v] : [];
}

function readConfig(cwd: string): Config {
  const file = join(cwd, "package.json");
  if (!existsSync(file)) return { exempt: [], warn: [], stylesheet: [] };
  const check = prop(prop(JSON.parse(readFileSync(file, "utf8")), "brand"), "check");
  return { exempt: toStrings(prop(check, "exempt")), warn: toStrings(prop(check, "warn")), stylesheet: toStrings(prop(check, "stylesheet")) };
}

function parseCli(argv: string[]) {
  return parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      help: { type: "boolean", short: "h", default: false },
      rules: { type: "string" },
      html: { type: "string" },
      "no-html": { type: "boolean", default: false },
      format: { type: "string", default: "text" },
      warn: { type: "string", multiple: true },
      stylesheet: { type: "string", multiple: true },
      since: { type: "string" },
    },
  });
}

function resolveRules(requested: readonly string[] | undefined, stylesheet: readonly string[]): { srcRules: SourceRule[]; pageRules: HtmlRule[] } | Plan {
  const wanted = (rule: Rule): boolean => (requested !== undefined ? requested.includes(rule) : !optInRules.some((r) => r === rule));
  const pageRules = htmlRules.filter(wanted);
  const srcRules = sourceRules.filter(wanted);
  if (!srcRules.includes("classes") || stylesheet.length > 0) return { srcRules, pageRules };
  if (requested !== undefined) return stop(2, "The classes rule needs the site's Tailwind stylesheet: --stylesheet <css> or brand.check.stylesheet in package.json.");
  console.error("classes skipped: no Tailwind stylesheet found (set brand.check.stylesheet in package.json).");
  return { srcRules: srcRules.filter((r) => r !== "classes"), pageRules };
}

function resolveTargets(givenPaths: readonly string[], values: ReturnType<typeof parseCli>["values"], cwd: string): { paths: readonly string[]; htmlDir: string | undefined } | Plan {
  let paths = givenPaths;
  if (paths.length === 0 && existsSync(join(cwd, "src"))) paths = ["src"];
  let htmlDir: string | undefined;
  if (!values["no-html"]) htmlDir = values.html ?? (holdsHtml(join(cwd, "dist")) ? "dist" : undefined);
  if (paths.length === 0 && htmlDir === undefined) return stop(2, "Nothing to check: no paths given, no ./src, and no built pages in ./dist.");
  return { paths, htmlDir };
}

function validateFormat(format: string): Format | Plan {
  if (format === "text" || format === "json") return format;
  return stop(2, "--format must be text or json");
}

function validateCommand(parsed: ReturnType<typeof parseCli>): { format: Format; givenPaths: string[]; requested: string[] | undefined; cliWarn: string[] } | Plan {
  const { values, positionals } = parsed;
  const command = positionals.at(0);
  if (values.help) return stop(0, usage, "out");
  if (command === undefined) return stop(2, usage);
  if (command !== "check") return stop(2, `Unknown command ${command}\n\n${usage}`);
  const format = validateFormat(values.format);
  if (typeof format !== "string") return format;
  const requested = values.rules !== undefined ? csv([values.rules]) : undefined;
  const cliWarn = csv(values.warn);
  const unknown = [...(requested ?? []), ...cliWarn].filter((r) => !isRule(r));
  if (unknown.length > 0) return stop(2, `Unknown rule ${unknown.join(", ")}. Rules: ${allRules.join(", ")}`);
  return { format, givenPaths: positionals.slice(1), requested, cliWarn };
}

function buildPlan(argv: string[], cwd: string): Plan {
  let parsed: ReturnType<typeof parseCli>;
  try {
    parsed = parseCli(argv);
  } catch (error) {
    return stop(2, `${error instanceof Error ? error.message : String(error)}\n${usage}`);
  }
  const cmd = validateCommand(parsed);
  if ("kind" in cmd) return cmd;
  const config = readConfig(cwd);
  const defaults = ["src/styles/app.css", "src/styles/global.css", "src/app.css"].filter((p) => existsSync(join(cwd, p))).slice(0, 1);
  const stylesheet = [csv(parsed.values.stylesheet), config.stylesheet, defaults].find((list) => list.length > 0) ?? [];
  const resolved = resolveRules(cmd.requested, stylesheet);
  if ("kind" in resolved) return resolved;
  const targets = resolveTargets(cmd.givenPaths, parsed.values, cwd);
  if ("kind" in targets) return targets;
  return {
    kind: "run",
    cwd,
    exempt: config.exempt,
    warn: new Set([...config.warn, ...cmd.cliWarn]),
    srcRules: resolved.srcRules,
    pageRules: resolved.pageRules,
    paths: targets.paths,
    htmlDir: targets.htmlDir,
    stylesheet,
    format: cmd.format,
    since: parsed.values.since,
  };
}

function formatSummary(levelled: readonly Levelled[], fileCount: number, plan: RunPlan): string {
  const scope = [plan.paths.length > 0 ? `source: ${plan.paths.join(" ")}` : "", plan.htmlDir !== undefined ? `html: ${plan.htmlDir}` : ""].filter((s) => s !== "").join("; ");
  if (levelled.length === 0) return `Brand check passed (${scope}).`;
  const errors = levelled.filter((f) => f.level === "error").length;
  const warnings = levelled.length - errors;
  const counts = new Map<string, number>();
  for (const f of levelled) counts.set(f.rule, (counts.get(f.rule) ?? 0) + 1);
  const summary = [...counts].map(([r, n]) => `${r} ${n}`).join(", ");
  const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? "" : "s"}`;
  return `\n${plural(errors, "error")}, ${plural(warnings, "warning")} (${summary}) in ${plural(fileCount, "file")} (${scope}).`;
}

function printFile(file: string, list: readonly Levelled[]): void {
  console.log(file);
  for (const f of list) {
    const where = f.line !== undefined ? String(f.line).padStart(5) : "    -";
    const slot = f.slot !== undefined ? ` [${f.slot}]` : "";
    console.log(`${where}  ${f.level === "error" ? "error" : "warn "}  ${f.rule.padEnd(8)}  ${f.snippet}${slot}\n              ${f.message}`);
  }
}

function printReport(findings: readonly Finding[], plan: RunPlan): number {
  const levelled: Levelled[] = findings.map((f) => ({ ...f, level: plan.warn.has(f.rule) ? "warning" : "error" }));
  const errors = levelled.filter((f) => f.level === "error").length;
  if (plan.format === "json") {
    console.log(JSON.stringify({ errors, warnings: levelled.length - errors, findings: levelled.map((f) => ({ ...f, file: show(plan.cwd, f.file) })) }, null, 2));
    return errors > 0 ? 1 : 0;
  }
  const byFile = new Map<string, Levelled[]>();
  for (const f of levelled) {
    const key = show(plan.cwd, f.file);
    byFile.set(key, [...(byFile.get(key) ?? []), f]);
  }
  for (const [file, list] of byFile) printFile(file, list);
  console.log(formatSummary(levelled, byFile.size, plan));
  return errors > 0 ? 1 : 0;
}

async function runPlan(plan: RunPlan): Promise<Finding[]> {
  const findings: Finding[] = [];
  if (plan.paths.length > 0 && plan.srcRules.length > 0) {
    findings.push(...(await checkSource(plan.paths, { rules: plan.srcRules, exempt: plan.exempt, cwd: plan.cwd, stylesheet: plan.stylesheet.length > 0 ? plan.stylesheet : undefined, since: plan.since })));
  }
  if (plan.htmlDir !== undefined && plan.pageRules.length > 0) {
    findings.push(...(await checkHtml(plan.htmlDir, { rules: plan.pageRules, exempt: plan.exempt, cwd: plan.cwd })));
  }
  return findings;
}

async function main(): Promise<number> {
  const plan = buildPlan(process.argv.slice(2), process.cwd());
  if (plan.kind === "exit") {
    (plan.stream === "out" ? console.log : console.error)(plan.text);
    return plan.code;
  }
  try {
    return printReport(await runPlan(plan), plan);
  } catch (error) {
    if (error instanceof MissingRootError) console.error(`Not found: ${error.missing.map((p) => show(plan.cwd, p)).join(", ")}`);
    else console.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
    return 2;
  }
}

main().then(
  (code) => process.exit(code),
  (error: unknown) => {
    console.error(error);
    process.exit(2);
  },
);
