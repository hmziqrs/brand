import { existsSync } from "node:fs";
import { resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolveFrom } from "./paths.ts";
import type { AstroIntegrationLogger } from "astro";

interface Finding {
  rule: string;
  file: string;
  line?: number;
  message: string;
  snippet: string;
  slot?: string;
}

interface ScopeView {
  name: string;
  paths: readonly string[];
  html?: string;
  htmlRules: readonly string[];
  warn: readonly string[];
}

interface LoadedView {
  dir: string;
  legacy?: { exempt: readonly string[]; warn: readonly string[] };
}

type Exemption = readonly string[] | ((file: string, rule: string) => boolean);

interface CheckHtmlOptions {
  rules?: readonly string[];
  exempt?: Exemption;
  cwd?: string;
}

interface BrandCheck {
  checkHtml(dir: string, options?: CheckHtmlOptions): Promise<Finding[]>;
  findConfig?(start: string): Promise<LoadedView | null>;
  resolveScopes?(loaded: LoadedView): ScopeView[];
  scopeExemption?(scope: ScopeView): (file: string, rule: string) => boolean;
}

type ScopeRun = {
  dir: string;
  rules: readonly string[];
  exempt: (file: string, rule: string) => boolean;
  warn: ReadonlySet<string>;
};
type Plan =
  | { kind: "scopes"; runs: readonly ScopeRun[]; cwd: string }
  | { kind: "default"; exempt?: Exemption; cwd: string; warn: ReadonlySet<string> };

type Levelled = Finding & { warning: boolean };

const under = (parent: string, child: string): boolean =>
  child === parent || child.startsWith(parent.endsWith(sep) ? parent : `${parent}${sep}`);

async function planFor(brandCheck: BrandCheck, out: string, logger: AstroIntegrationLogger): Promise<Plan | null> {
  const fallback: Plan = { kind: "default", cwd: out, warn: new Set() };
  const findConfig = brandCheck.findConfig?.bind(brandCheck);
  const resolveScopes = brandCheck.resolveScopes?.bind(brandCheck);
  const scopeExemption = brandCheck.scopeExemption?.bind(brandCheck);
  if (findConfig === undefined || resolveScopes === undefined || scopeExemption === undefined) return fallback;
  const loaded = await findConfig(out);
  if (loaded === null) return fallback;
  const scopes = resolveScopes(loaded);
  if (scopes.length === 0) {
    return loaded.legacy === undefined
      ? fallback
      : { kind: "default", exempt: loaded.legacy.exempt, cwd: loaded.dir, warn: new Set(loaded.legacy.warn) };
  }
  const owners = scopes.filter(
    (scope) => scope.html !== undefined && (under(scope.html, out) || under(out, scope.html)),
  );
  if (owners.length === 0) {
    logger.info(`Built pages are not checked: no brand scope declares html for ${out}.`);
    return null;
  }
  const withRules = owners.filter((scope) => scope.htmlRules.length > 0);
  if (withRules.length === 0) {
    logger.info(`Built pages are not checked: no brand scope owning ${out} runs an HTML rule.`);
    return null;
  }
  const runs = withRules.flatMap((scope): ScopeRun[] => {
    const dir = under(out, scope.html ?? out) ? (scope.html ?? out) : out;
    if (!existsSync(dir)) return [];
    return [{ dir, rules: scope.htmlRules, exempt: scopeExemption(scope), warn: new Set(scope.warn) }];
  });
  if (runs.length === 0) {
    logger.info(`Built pages are not checked: the brand scopes owning ${out} have no built pages directory.`);
    return null;
  }
  return { kind: "scopes", runs, cwd: loaded.dir };
}

async function collect(brandCheck: BrandCheck, plan: Plan, out: string): Promise<Levelled[]> {
  if (plan.kind === "default") {
    const findings = await brandCheck.checkHtml(out, { exempt: plan.exempt, cwd: plan.cwd });
    return findings.map((finding) => ({ ...finding, warning: plan.warn.has(finding.rule) }));
  }
  const seen = new Map<string, Levelled>();
  for (const run of plan.runs) {
    for (const finding of await brandCheck.checkHtml(run.dir, {
      rules: run.rules,
      exempt: run.exempt,
      cwd: plan.cwd,
    })) {
      const key = `${finding.rule}:${finding.file}:${finding.line ?? 0}:${finding.snippet}:${finding.slot ?? ""}`;
      const warning = run.warn.has(finding.rule);
      const previous = seen.get(key);
      if (previous === undefined || (previous.warning && !warning)) seen.set(key, { ...finding, warning });
    }
  }
  return [...seen.values()];
}

function summary(findings: readonly Finding[], out: string): string {
  const lines = findings.map(
    (f) =>
      `  ${f.file.startsWith(out) ? f.file.slice(out.length) : f.file}${f.line ? `:${f.line}` : ""} [${f.rule}]${f.slot ? ` (${f.slot})` : ""} ${f.message}${f.snippet ? `: ${f.snippet}` : ""}`,
  );
  return `${findings.length} brand rule ${findings.length === 1 ? "finding" : "findings"} in built pages:\n${lines.join("\n")}`;
}

export async function checkBuiltHtml({
  dir,
  root,
  level,
  logger,
}: {
  dir: URL;
  root: string;
  level: "warn" | "error";
  logger: AstroIntegrationLogger;
}) {
  const entry = resolveFrom("@hmziqrs/brand-check", root);
  if (!entry) {
    logger.info("@hmziqrs/brand-check is not installed, so built pages were not checked against the brand rules.");
    return;
  }
  const brandCheck = (await import(pathToFileURL(entry).href)) as BrandCheck;
  const out = resolve(fileURLToPath(dir));
  let plan: Plan | null;
  try {
    plan = await planFor(brandCheck, out, logger);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (level === "error") throw error;
    logger.warn(message);
    return;
  }
  if (plan === null) return;
  const findings = await collect(brandCheck, plan, out);
  if (findings.length === 0) {
    logger.info("Built pages follow the brand rules.");
    return;
  }
  const errors = findings.filter((finding) => !finding.warning);
  const warnings = findings.filter((finding) => finding.warning);
  if (level === "error" && errors.length > 0) {
    if (warnings.length > 0) logger.warn(summary(warnings, out));
    throw new Error(summary(errors, out));
  }
  logger.warn(summary(findings, out));
}
