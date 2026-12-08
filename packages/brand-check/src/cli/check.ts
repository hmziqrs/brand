import { existsSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { allRules, checkHtml, checkSource, ConfigError, findConfig, htmlRules, MissingRootError, optInRules, resolveScopes, scopeExemption, sourceRules } from "../../index.ts";
import type { Finding, HtmlRule, LoadedConfig, ResolvedScope, Rule, SourceRule } from "../../index.ts";
import type { Command } from "./command.ts";

export const checkUsage = `Usage: hmziq-brand check [paths...] [options]

Checks the hmziq brand rules.
  With no paths, every scope in the nearest brand.config.ts/js/mjs/json runs.
  Without a config, source rules run on ./src and HTML rules on ./dist when built pages exist.

  Source rules (${sourceRules.join(", ")}) run on source files.
  HTML rules (${htmlRules.join(", ")}) run on built pages.

Options:
  --rules a,b           only these rules (${allRules.join(", ")}); ${optInRules.join(" and ")} run only when named
  --since <rev>         comments and suppressions report only what is new since this git revision
  --html <dir>          run the HTML rules on this folder of built pages
  --no-html             skip the HTML rules
  --stylesheet <css>    the Tailwind entry stylesheet the classes rule compiles against
  --format text|json    output format, default text
  --warn <rule>         report this rule as a warning, not an error (repeatable, or a,b)
  -h, --help            show this

Config: brand.config.ts, brand.config.js, brand.config.mjs, brand.config.json, or package.json "brand".
Exit 1 when any finding is an error.`;

type Format = "text" | "json";
type ExitPlan = { kind: "exit"; code: number; stream: "out" | "err"; text: string };
type Parsed = ReturnType<typeof parseCli>;
type Input = { format: Format; givenPaths: string[]; requested: string[] | undefined; cliWarn: string[]; values: Parsed["values"] };
type LegacyPlan = {
  kind: "legacy";
  cwd: string;
  paths: readonly string[];
  htmlDir: string | undefined;
  stylesheet: readonly string[];
  srcRules: readonly SourceRule[];
  pageRules: readonly HtmlRule[];
  exempt: readonly string[];
  exemptDir: string;
  warn: ReadonlySet<Rule>;
  format: Format;
  since: string | undefined;
};
type ScopeRun = {
  scope: ResolvedScope;
  paths: readonly string[];
  htmlDir: string | undefined;
  stylesheet: readonly string[];
  srcRules: readonly SourceRule[];
  pageRules: readonly HtmlRule[];
  warn: ReadonlySet<Rule>;
  since: string | undefined;
};
type ScopePlan = { kind: "scopes"; cwd: string; scopes: readonly ScopeRun[]; format: Format };
type Plan = ExitPlan | LegacyPlan | ScopePlan;
type Collected = { label: string; findings: readonly Finding[]; warn: ReadonlySet<Rule> };
type Levelled = Finding & { level: "warning" | "error" };

const stop = (code: number, text: string, stream: "out" | "err" = "err"): ExitPlan => ({ kind: "exit", code, stream, text });
const csv = (values: readonly string[] | undefined): string[] =>
  (values ?? []).flatMap((value) => value.split(",").map((part) => part.trim()).filter((part) => part !== ""));
const isRule = (value: string): value is Rule => allRules.some((rule) => rule === value);
const isOptIn = (rule: Rule): boolean => optInRules.some((candidate) => candidate === rule);
const show = (cwd: string, file: string): string => {
  const rel = relative(cwd, file);
  return rel !== "" && !rel.startsWith("..") ? rel : file;
};

function holdsHtml(dir: string): boolean {
  if (!existsSync(dir) || !statSync(dir).isDirectory()) return false;
  return readdirSync(dir, { withFileTypes: true }).some((entry) =>
    entry.isDirectory() ? !entry.name.startsWith(".") && entry.name !== "node_modules" && holdsHtml(join(dir, entry.name)) : entry.name.endsWith(".html"),
  );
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

function validateFormat(format: string): Format | ExitPlan {
  if (format === "text" || format === "json") return format;
  return stop(2, "--format must be text or json");
}

function validate(parsed: Parsed): Input | ExitPlan {
  const { values, positionals } = parsed;
  if (values.help) return stop(0, checkUsage, "out");
  const format = validateFormat(values.format);
  if (typeof format !== "string") return format;
  const requested = values.rules !== undefined ? csv([values.rules]) : undefined;
  const cliWarn = csv(values.warn);
  const unknown = [...(requested ?? []), ...cliWarn].filter((rule) => !isRule(rule));
  if (unknown.length > 0) return stop(2, `Unknown rule ${unknown.join(", ")}. Rules: ${allRules.join(", ")}`);
  return { format, givenPaths: positionals, requested, cliWarn, values };
}

function resolveRules(requested: readonly string[] | undefined, stylesheet: readonly string[], fallback?: { srcRules: readonly SourceRule[]; pageRules: readonly HtmlRule[] }): { srcRules: SourceRule[]; pageRules: HtmlRule[] } | ExitPlan {
  const wanted = (rule: Rule): boolean => (requested !== undefined ? requested.includes(rule) : !isOptIn(rule));
  const srcRules = fallback !== undefined && requested === undefined ? [...fallback.srcRules] : sourceRules.filter(wanted);
  const pageRules = fallback !== undefined && requested === undefined ? [...fallback.pageRules] : htmlRules.filter(wanted);
  if (!srcRules.includes("classes") || stylesheet.length > 0) return { srcRules, pageRules };
  if (requested !== undefined || fallback !== undefined) {
    return stop(2, "The classes rule needs a Tailwind stylesheet: --stylesheet <css> or scopes[].stylesheet in brand.config.ts / package.json brand.check.");
  }
  console.error("classes skipped: no Tailwind stylesheet found (set brand.check.stylesheet in package.json or brand.config.ts).");
  return { srcRules: srcRules.filter((rule) => rule !== "classes"), pageRules };
}

function legacyTargets(givenPaths: readonly string[], values: Parsed["values"], cwd: string): { paths: string[]; htmlDir: string | undefined } | ExitPlan {
  let paths = [...givenPaths];
  if (paths.length === 0 && existsSync(join(cwd, "src"))) paths = ["src"];
  const htmlDir = values["no-html"] ? undefined : values.html !== undefined ? resolve(cwd, values.html) : holdsHtml(join(cwd, "dist")) ? join(cwd, "dist") : undefined;
  if (paths.length === 0 && htmlDir === undefined) return stop(2, "Nothing to check: no paths given, no ./src, and no built pages in ./dist.");
  return { paths: paths.map((path) => resolve(cwd, path)), htmlDir };
}

function legacyPlan(loaded: LoadedConfig | null, input: Input, cwd: string): Plan {
  const targets = legacyTargets(input.givenPaths, input.values, cwd);
  if ("kind" in targets) return targets;
  const config = loaded?.legacy;
  const cliSheets = csv(input.values.stylesheet).map((path) => resolve(cwd, path));
  const configSheets = (config?.stylesheet ?? []).map((path) => resolve(loaded?.dir ?? cwd, path));
  const defaults = ["src/styles/app.css", "src/styles/global.css", "src/app.css"].filter((path) => existsSync(join(cwd, path))).slice(0, 1).map((path) => join(cwd, path));
  const stylesheet = [cliSheets, configSheets, defaults].find((list) => list.length > 0) ?? [];
  const rules = resolveRules(input.requested, stylesheet);
  if ("kind" in rules) return rules;
  return {
    kind: "legacy",
    cwd,
    paths: targets.paths,
    htmlDir: targets.htmlDir,
    stylesheet,
    srcRules: rules.srcRules,
    pageRules: rules.pageRules,
    exempt: config?.exempt ?? [],
    exemptDir: loaded?.dir ?? cwd,
    warn: new Set([...(config?.warn ?? []), ...input.cliWarn.filter(isRule)]),
    format: input.format,
    since: input.values.since ?? loaded?.config.since,
  };
}

function scopeRun(scope: ResolvedScope, input: Input, cwd: string): ScopeRun | ExitPlan {
  const cliSheets = csv(input.values.stylesheet).map((path) => resolve(cwd, path));
  const stylesheet = cliSheets.length > 0 ? cliSheets : scope.stylesheet;
  const rules = resolveRules(input.requested, stylesheet, { srcRules: scope.sourceRules, pageRules: scope.htmlRules });
  if ("kind" in rules) return rules;
  const html = input.values["no-html"]
    ? undefined
    : input.values.html !== undefined
      ? resolve(cwd, input.values.html)
      : scope.html !== undefined && existsSync(scope.html)
        ? scope.html
        : undefined;
  return {
    scope,
    paths: scope.paths,
    htmlDir: html,
    stylesheet,
    srcRules: rules.srcRules,
    pageRules: rules.pageRules,
    warn: new Set([...scope.warn, ...input.cliWarn.filter(isRule)]),
    since: input.values.since ?? scope.since,
  };
}

function scopePlan(loaded: LoadedConfig, input: Input, cwd: string): Plan {
  const runs: ScopeRun[] = [];
  for (const scope of resolveScopes(loaded)) {
    const run = scopeRun(scope, input, cwd);
    if ("kind" in run) return run;
    if (run.paths.length > 0 || run.htmlDir !== undefined) runs.push(run);
  }
  if (runs.length === 0) return stop(2, `Nothing to check: ${show(cwd, loaded.path)} defines no runnable scopes.`);
  return { kind: "scopes", cwd, scopes: runs, format: input.format };
}

async function buildPlan(argv: string[], cwd: string): Promise<Plan> {
  let parsed: Parsed;
  try {
    parsed = parseCli(argv);
  } catch (error) {
    return stop(2, `${error instanceof Error ? error.message : String(error)}\n${checkUsage}`);
  }
  const input = validate(parsed);
  if ("kind" in input) return input;
  let loaded: LoadedConfig | null;
  try {
    loaded = await findConfig(cwd, cwd);
  } catch (error) {
    return stop(2, error instanceof Error ? error.message : String(error));
  }
  if (input.givenPaths.length === 0 && loaded !== null && (loaded.config.scopes?.length ?? 0) > 0) {
    try {
      return scopePlan(loaded, input, cwd);
    } catch (error) {
      return stop(2, error instanceof Error ? error.message : String(error));
    }
  }
  return legacyPlan(loaded, input, cwd);
}

async function runLegacy(plan: LegacyPlan): Promise<Collected[]> {
  const findings: Finding[] = [];
  if (plan.paths.length > 0 && plan.srcRules.length > 0) {
    findings.push(...(await checkSource(plan.paths, { rules: plan.srcRules, exempt: plan.exempt, cwd: plan.exemptDir, stylesheet: plan.stylesheet.length > 0 ? plan.stylesheet : undefined, since: plan.since })));
  }
  if (plan.htmlDir !== undefined && plan.pageRules.length > 0) {
    findings.push(...(await checkHtml(plan.htmlDir, { rules: plan.pageRules, exempt: plan.exempt, cwd: plan.exemptDir })));
  }
  return [{ label: "", findings, warn: plan.warn }];
}

async function runScope(run: ScopeRun): Promise<Finding[]> {
  const exempt = scopeExemption(run.scope);
  const findings: Finding[] = [];
  if (run.paths.length > 0 && run.srcRules.length > 0) {
    findings.push(...(await checkSource(run.paths, { rules: run.srcRules, exempt, cwd: run.scope.dir, stylesheet: run.stylesheet.length > 0 ? run.stylesheet : undefined, defines: run.scope.defines.length > 0 ? run.scope.defines : undefined, since: run.since })));
  }
  if (run.htmlDir !== undefined && run.pageRules.length > 0) {
    findings.push(...(await checkHtml(run.htmlDir, { rules: run.pageRules, exempt, cwd: run.scope.dir })));
  }
  return findings;
}

function runPlan(plan: LegacyPlan | ScopePlan): Promise<Collected[]> {
  if (plan.kind === "legacy") return runLegacy(plan);
  return Promise.all(plan.scopes.map(async (run) => ({ label: run.scope.name, findings: await runScope(run), warn: run.warn })));
}

const plural = (count: number, word: string): string => `${count} ${word}${count === 1 ? "" : "s"}`;

function scopeText(plan: LegacyPlan | ScopePlan): string[] {
  if (plan.kind === "legacy") return [plan.paths.length > 0 ? `source: ${plan.paths.map((path) => show(plan.cwd, path)).join(" ")}` : "", plan.htmlDir !== undefined ? `html: ${show(plan.cwd, plan.htmlDir)}` : ""].filter((part) => part !== "");
  return [`scopes: ${plan.scopes.map((run) => run.scope.name).join(", ")}`];
}

function formatSummary(levelled: readonly Levelled[], fileCount: number, plan: LegacyPlan | ScopePlan): string {
  const scope = scopeText(plan).join("; ");
  if (levelled.length === 0) return `Brand check passed (${scope}).`;
  const errors = levelled.filter((finding) => finding.level === "error").length;
  const warnings = levelled.length - errors;
  const counts = new Map<string, number>();
  for (const finding of levelled) counts.set(finding.rule, (counts.get(finding.rule) ?? 0) + 1);
  const summary = [...counts].map(([rule, count]) => `${rule} ${count}`).join(", ");
  return `\n${plural(errors, "error")}, ${plural(warnings, "warning")} (${summary}) in ${plural(fileCount, "file")} (${scope}).`;
}

function printFile(file: string, list: readonly Levelled[]): void {
  console.log(file);
  for (const finding of list) {
    const where = finding.line !== undefined ? String(finding.line).padStart(5) : "    -";
    const slot = finding.slot !== undefined ? ` [${finding.slot}]` : "";
    console.log(`${where}  ${finding.level === "error" ? "error" : "warn "}  ${finding.rule.padEnd(8)}  ${finding.snippet}${slot}\n              ${finding.message}`);
  }
}

function printReport(collected: readonly Collected[], plan: LegacyPlan | ScopePlan): number {
  const levelled: Levelled[] = collected.flatMap((group) => group.findings.map((finding) => ({ ...finding, level: group.warn.has(finding.rule) ? "warning" : "error" })));
  const errors = levelled.filter((finding) => finding.level === "error").length;
  if (plan.format === "json") {
    console.log(JSON.stringify({ errors, warnings: levelled.length - errors, findings: levelled.map((finding) => ({ ...finding, file: show(plan.cwd, finding.file) })) }, null, 2));
    return errors > 0 ? 1 : 0;
  }
  const byFile = new Map<string, Levelled[]>();
  for (const finding of levelled) {
    const key = show(plan.cwd, finding.file);
    byFile.set(key, [...(byFile.get(key) ?? []), finding]);
  }
  for (const [file, list] of byFile) printFile(file, list);
  console.log(formatSummary(levelled, byFile.size, plan));
  return errors > 0 ? 1 : 0;
}

export async function runCheck(argv: string[], cwd: string): Promise<number> {
  const plan = await buildPlan(argv, cwd);
  if (plan.kind === "exit") {
    (plan.stream === "out" ? console.log : console.error)(plan.text);
    return plan.code;
  }
  try {
    return printReport(await runPlan(plan), plan);
  } catch (error) {
    if (error instanceof MissingRootError) console.error(`Not found: ${error.missing.map((path) => show(plan.cwd, path)).join(", ")}`);
    else if (error instanceof ConfigError) console.error(error.message);
    else console.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
    return 2;
  }
}

export const check: Command = {
  name: "check",
  summary: "check source files and built pages against the brand rules",
  usage: checkUsage,
  run: runCheck,
};
