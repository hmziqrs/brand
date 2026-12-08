import { resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { importFrom } from "./load-site.ts";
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

type Plan = { rules?: readonly string[]; exempt?: Exemption; cwd: string; warn: ReadonlySet<string> };

const under = (parent: string, child: string): boolean => child === parent || child.startsWith(parent.endsWith(sep) ? parent : `${parent}${sep}`);

const owns = (scope: ScopeView, out: string): boolean =>
  (scope.html !== undefined && (under(scope.html, out) || under(out, scope.html))) || scope.paths.some((path) => under(path, out));

async function planFor(brandCheck: BrandCheck, out: string, logger: AstroIntegrationLogger): Promise<Plan | null> {
  const fallback: Plan = { cwd: out, warn: new Set() };
  const findConfig = brandCheck.findConfig?.bind(brandCheck);
  const resolveScopes = brandCheck.resolveScopes?.bind(brandCheck);
  const scopeExemption = brandCheck.scopeExemption?.bind(brandCheck);
  if (findConfig === undefined || resolveScopes === undefined || scopeExemption === undefined) return fallback;
  const loaded = await findConfig(out);
  if (loaded === null) return fallback;
  const owners = resolveScopes(loaded).filter((scope) => owns(scope, out));
  if (owners.length === 0) {
    if (loaded.legacy === undefined) return fallback;
    return { exempt: loaded.legacy.exempt, cwd: loaded.dir, warn: new Set(loaded.legacy.warn) };
  }
  const rules = [...new Set(owners.flatMap((scope) => scope.htmlRules))];
  if (rules.length === 0) {
    logger.info(`Built pages are not checked: no brand scope owning ${out} runs an HTML rule.`);
    return null;
  }
  const tests = owners.map((scope) => scopeExemption(scope));
  return {
    rules,
    exempt: (file, rule) => tests.some((test) => test(file, rule)),
    cwd: loaded.dir,
    warn: new Set(owners.flatMap((scope) => scope.warn)),
  };
}

function summary(findings: readonly Finding[], out: string): string {
  const lines = findings.map((f) => `  ${f.file.startsWith(out) ? f.file.slice(out.length) : f.file}${f.line ? `:${f.line}` : ""} [${f.rule}]${f.slot ? ` (${f.slot})` : ""} ${f.message}${f.snippet ? `: ${f.snippet}` : ""}`);
  return `${findings.length} brand rule ${findings.length === 1 ? "finding" : "findings"} in built pages:\n${lines.join("\n")}`;
}

export async function checkBuiltHtml({ dir, root, level, logger }: { dir: URL; root: string; level: "warn" | "error"; logger: AstroIntegrationLogger }) {
  const entry = resolveFrom("@hmziq/brand-check", root);
  if (!entry) {
    logger.info("@hmziq/brand-check is not installed, so built pages were not checked against the brand rules.");
    return;
  }
  const brandCheck = (await importFrom(entry, root)).module as BrandCheck;
  const out = resolve(fileURLToPath(dir));
  const plan = await planFor(brandCheck, out, logger);
  if (plan === null) return;
  const findings = await brandCheck.checkHtml(out, { rules: plan.rules, exempt: plan.exempt, cwd: plan.cwd });
  if (findings.length === 0) {
    logger.info("Built pages follow the brand rules.");
    return;
  }
  const errors = findings.filter((finding) => !plan.warn.has(finding.rule));
  const warnings = findings.filter((finding) => plan.warn.has(finding.rule));
  if (level === "error" && errors.length > 0) {
    if (warnings.length > 0) logger.warn(summary(warnings, out));
    throw new Error(summary(errors, out));
  }
  logger.warn(summary(findings, out));
}
