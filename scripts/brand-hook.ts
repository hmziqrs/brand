import { existsSync } from "node:fs";
import { relative, sep } from "node:path";
import { checkSource, findConfig, resolveScopes, scopeExemption, type Finding, type ResolvedScope, type SourceRule } from "../packages/brand-check/index.ts";

const input = JSON.parse(await new Response(Bun.stdin.stream()).text()) as { tool_input?: { file_path?: string } };
const path = input.tool_input?.file_path;
if (!path || !/\.(?:m?[jt]sx?|cjs|css|astro|svelte|html)$/.test(path) || !existsSync(path)) process.exit(0);

const loaded = await findConfig(path);
if (loaded === null) process.exit(0);
const scopes = resolveScopes(loaded);

if (/\.(?:[cm]?[jt]s|[jt]sx?|svelte|astro)$/.test(path)) {
  const oxlint = Bun.spawnSync(["bunx", "oxlint", "--deny-warnings", "--report-unused-disable-directives-severity=error", path], { cwd: loaded.dir, stdout: "inherit", stderr: "inherit" });
  if (oxlint.exitCode !== 0) process.exit(2);
}

const source = /\.(?:tsx?|css|astro|svelte)$/.test(path);
const gated = /\.(?:[cm]?[jt]sx?|css|astro|svelte|html)$/.test(path);
const within = (dirs: readonly string[]): boolean => dirs.some((dir) => path === dir || path.startsWith(dir.endsWith(sep) ? dir : `${dir}${sep}`));

const applicable = (scope: ResolvedScope): SourceRule[] =>
  scope.sourceRules.filter((rule) => {
    if (rule === "classes" && scope.stylesheet.length === 0) return false;
    return rule === "comments" || rule === "suppressions" ? gated : source;
  });

const runs = scopes.filter((scope) => within(scope.paths)).map((scope): Promise<Finding[]> => {
  const rules = applicable(scope);
  if (rules.length === 0) return Promise.resolve([]);
  return checkSource([path], {
    rules,
    exempt: scopeExemption(scope),
    cwd: scope.dir,
    stylesheet: scope.stylesheet.length > 0 ? scope.stylesheet : undefined,
    defines: scope.defines.length > 0 ? scope.defines : undefined,
    since: scope.since,
  });
});

const seen = new Set<string>();
const findings = (await Promise.all(runs)).flat().filter((finding) => {
  const key = `${finding.rule}:${finding.file}:${finding.line ?? 0}:${finding.snippet}`;
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
});

if (!findings.length) process.exit(0);
const file = relative(loaded.dir, path);
const shown = file !== "" && !file.startsWith("..") ? file : path;
console.error(`Brand check failed on ${shown} (fix these; the gates in bun run lint fail on them too):`);
for (const finding of findings) console.error(`  ${finding.line ?? 0}  ${finding.rule}  ${finding.snippet}  (${finding.message})`);
process.exit(2);
