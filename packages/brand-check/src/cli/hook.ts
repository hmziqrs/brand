import { execFileSync, spawnSync } from "node:child_process";
import type { SpawnSyncReturns } from "node:child_process";
import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { checkSource } from "../engine.ts";
import { createScanCache } from "../files.ts";
import { inside as under } from "../markup.ts";
import { ConfigError, findConfig, missingStylesheet, resolveScopes, scopeExemption } from "../config.ts";
import type { LoadedConfig, ResolvedScope } from "../config.ts";
import type { Rule, ScanCache, SourceRule } from "../types.ts";
import { dedupeFindings, type Command, type LevelledFinding } from "./command.ts";
import { ruleFixes } from "./fix.ts";
import {
  hasOxlintConfig,
  isComponent,
  lintingBunfig,
  prepareBunLint,
  prepareLint,
  prepareNativeLint,
  type LintSetup,
} from "./lint.ts";
import { bunTool, programFor, resolveTool } from "./tools.ts";
import type { ResolvedTool } from "./tools.ts";

export const hookUsage = `Usage: hmziq-brand hook [options]

Checks the files an edit tool just wrote against the brand rules of every scope that owns them,
and runs bun lint under Bun (or oxlint when installed) on them with the same preset and flags as hmziq-brand lint
(--type-aware is built into bun lint, or added when oxlint-tsgolint is installed).
Without --file, reads Claude Code PostToolUse JSON from stdin.

Options:
  --file <path>   check this file (repeatable); skips stdin
  --since <rev>   comments and suppressions report only new lines since this rev;
                  other source rules scan changed files (default: HEAD, or config since)
  -h, --help      show this

Exit 2 with findings on stderr when an edited file breaks an error rule. Exit 0 when clean or outside every scope.`;

type Json = Record<string, unknown>;

const isRecord = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const sourceFile = /\.(?:tsx?|css|astro|svelte)$/;
const lintFile = /\.(?:[cm]?[jt]sx?|svelte|astro)$/;
const commentFile = /\.(?:[cm]?[jt]sx?|css|astro|svelte|html)$/;

function fileOf(edit: unknown): string | undefined {
  if (typeof edit === "string") return edit;
  if (!isRecord(edit)) return undefined;
  const path = edit.file_path ?? edit.path;
  return typeof path === "string" ? path : undefined;
}

function editFiles(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map(fileOf).filter((file): file is string => file !== undefined);
}

function stdinFiles(text: string, cwd: string): string[] {
  if (text.trim() === "") return [];
  const input: unknown = JSON.parse(text);
  if (!isRecord(input)) return [];
  const base = typeof input.cwd === "string" ? input.cwd : cwd;
  const tool = isRecord(input.tool_input) ? input.tool_input : {};
  const files: string[] = [];
  for (const key of ["file_path", "path"]) {
    const path = tool[key];
    if (typeof path === "string") files.push(path);
  }
  files.push(...editFiles(tool.edits), ...editFiles(tool.files));
  return files.map((file) => resolve(base, file));
}

function findOxlint(start: string): string | null {
  let dir = start;
  for (;;) {
    for (const name of process.platform === "win32" ? ["oxlint.cmd", "oxlint.exe"] : ["oxlint"]) {
      const bin = join(dir, "node_modules", ".bin", name);
      if (existsSync(bin)) return bin;
    }
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

type HookLinter = ResolvedTool | { kind: "bin"; bin: string; prefix: readonly string[] };

function resolveHookLinter(first: string, cwd: string): HookLinter | null {
  const configured = isComponent(first) || lintingBunfig(cwd) === undefined ? null : bunTool("lint", cwd);
  if (configured !== null) return configured;
  const local = findOxlint(dirname(first));
  if (local !== null) return { kind: "bin", bin: local, prefix: [] };
  // why: Bun's createRequire.resolve auto-installs oxlint from cache without native bindings when node_modules/oxlint is absent.
  if (typeof process.versions.bun === "string" && !existsSync(join(cwd, "node_modules", "oxlint", "package.json"))) {
    return { kind: "bun", bin: "lint", prefix: ["--no-script"] };
  }
  return resolveTool("oxlint", "oxlint", "lint", cwd);
}

function runHookLinter(tool: HookLinter, setup: LintSetup, cwd: string): SpawnSyncReturns<string> {
  const { args, runtimeArgs = [] } = setup;
  if (tool.kind === "bun" || tool.kind === "package") {
    return spawnSync(programFor(tool.bin), [...runtimeArgs, tool.bin, ...tool.prefix, ...args], {
      cwd,
      encoding: "utf8",
    });
  }
  return spawnSync(tool.bin, args, {
    cwd,
    encoding: "utf8",
    shell: process.platform === "win32" && tool.bin.endsWith(".cmd"),
  });
}

function prepareHookLint(files: readonly string[], cwd: string, isBun: boolean): Promise<LintSetup | string> {
  if (!isBun) return prepareLint(files, cwd);
  if (hasOxlintConfig(cwd) || files.some(isComponent)) return prepareBunLint(files, cwd);
  return Promise.resolve(prepareNativeLint(files, cwd));
}

async function lintFiles(files: readonly string[], cwd: string): Promise<string | null> {
  const failures = await Promise.all([
    oxlintBatch(files.filter(isComponent), cwd),
    oxlintBatch(
      files.filter((file) => !isComponent(file)),
      cwd,
    ),
  ]);
  const found = failures.filter((failure) => failure !== null);
  return found.length === 0 ? null : found.join("\n");
}

async function oxlintBatch(files: readonly string[], cwd: string): Promise<string | null> {
  if (files.length === 0) return null;
  const first = files[0];
  if (first === undefined) return null;
  const tool = resolveHookLinter(first, cwd);
  if (tool === null) return null;
  const isBun = tool.kind === "bun";
  const setup = await prepareHookLint(files, cwd, isBun);
  const label = files.length === 1 ? first : `${files.length} files`;
  const name = isBun ? "bun lint" : "oxlint";
  if (typeof setup === "string") return `${name} failed on ${label}:\n${setup}`;
  let result: SpawnSyncReturns<string>;
  try {
    result = runHookLinter(tool, setup, cwd);
  } finally {
    setup.cleanup();
  }
  if (result.status === 0) return null;
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();
  const reason = result.error?.message ?? output;
  return `${name} failed on ${label}${reason ? `:\n${reason}` : ""}`;
}

function gitHas(dir: string, rev: string, cache: Map<string, boolean>): boolean {
  const key = `${dir}\0${rev}`;
  const cached = cache.get(key);
  if (cached !== undefined) return cached;
  let ok = false;
  try {
    execFileSync("git", ["rev-parse", "--verify", "--quiet", rev], { cwd: dir, stdio: "ignore" });
    ok = true;
  } catch {
    ok = false;
  }
  cache.set(key, ok);
  return ok;
}

function applicable(scope: ResolvedScope, file: string): SourceRule[] {
  return scope.sourceRules.filter((rule) => {
    if (rule === "classes") return scope.stylesheet.length > 0 || scope.classesExplicit;
    if (rule === "comments" || rule === "suppressions") return commentFile.test(file);
    return sourceFile.test(file);
  });
}

const parseCli = (argv: string[]) =>
  parseArgs({
    args: argv,
    allowPositionals: false,
    options: {
      file: { type: "string", multiple: true },
      since: { type: "string" },
      help: { type: "boolean", short: "h", default: false },
    },
  });

type DirGroup = { dir: string; files: { file: string; owners: ResolvedScope[] }[] };
type Report = { dir: string; findings: LevelledFinding[]; oxlint?: string };

async function groupTargets(targets: readonly string[]): Promise<DirGroup[]> {
  const byDir = new Map<string, DirGroup>();
  for (const file of targets) {
    const loaded: LoadedConfig | null = await findConfig(file);
    if (loaded === null) continue;
    const owners = resolveScopes(loaded).filter((scope) => scope.paths.some((path) => under(path, file)));
    if (owners.length === 0) continue;
    const group = byDir.get(loaded.dir) ?? { dir: loaded.dir, files: [] };
    group.files.push({ file, owners });
    byDir.set(loaded.dir, group);
  }
  return [...byDir.values()];
}

function runOwnerScope(
  scope: ResolvedScope,
  file: string,
  since: string | undefined,
  cache: ScanCache,
): Promise<LevelledFinding[]> {
  const rules = applicable(scope, file);
  if (rules.length === 0) return Promise.resolve([]);
  if (rules.includes("classes")) {
    const missing = missingStylesheet(scope.stylesheet);
    if (missing !== undefined)
      throw new ConfigError(scope.config, `scope "${scope.name}" stylesheet does not exist: ${missing}`);
  }
  const warn = new Set<Rule>(scope.warn);
  return checkSource([file], {
    rules,
    exempt: scopeExemption(scope),
    cwd: scope.dir,
    stylesheet: scope.stylesheet.length > 0 ? scope.stylesheet : undefined,
    defines: scope.defines.length > 0 ? scope.defines : undefined,
    ban: scope.ban.length > 0 ? scope.ban : undefined,
    kit: scope.kit.length > 0 ? scope.kit : undefined,
    since,
    cache,
  }).then((found) => found.map((finding) => ({ ...finding, level: warn.has(finding.rule) ? "warning" : "error" })));
}

function resolveScopeSince(
  scope: ResolvedScope,
  cliSince: string | undefined,
  dir: string,
  gitCache: Map<string, boolean>,
): string | undefined {
  if (cliSince !== undefined) return cliSince;
  if (scope.since !== undefined) return scope.since;
  const needsGate = scope.sourceRules.includes("comments") || scope.sourceRules.includes("suppressions");
  return needsGate && gitHas(dir, "HEAD", gitCache) ? "HEAD" : undefined;
}

async function checkGroup(
  group: DirGroup,
  cliSince: string | undefined,
  cache: ScanCache,
  gitCache: Map<string, boolean>,
): Promise<Report> {
  const lintTargets = group.files.map((item) => item.file).filter((file) => lintFile.test(file));
  const [failure, findingsList] = await Promise.all([
    lintFiles(lintTargets, group.dir),
    Promise.all(
      group.files.flatMap(({ file, owners }) =>
        owners.map((scope) =>
          runOwnerScope(scope, file, resolveScopeSince(scope, cliSince, group.dir, gitCache), cache),
        ),
      ),
    ),
  ]);
  return { dir: group.dir, findings: findingsList.flat(), ...(failure !== null ? { oxlint: failure } : {}) };
}

function printHookRules(ruleNotes: ReadonlyMap<Rule, string>): void {
  if (ruleNotes.size === 0) return;
  console.error("Rules:");
  for (const [rule, message] of ruleNotes) {
    console.error(`  ${rule}: ${message}`);
    const fix = ruleFixes[rule];
    if (fix !== undefined) console.error(`  fix: ${fix}`);
  }
}

function report(reports: readonly Report[]): number {
  let failed = false;
  const ruleNotes = new Map<Rule, string>();
  for (const item of reports) {
    if (item.oxlint !== undefined) {
      failed = true;
      console.error(item.oxlint);
    }
    const errors = dedupeFindings(item.findings).filter((finding) => finding.level === "error");
    if (errors.length === 0) continue;
    failed = true;
    const byFile = new Map<string, LevelledFinding[]>();
    for (const finding of errors) {
      const list = byFile.get(finding.file) ?? [];
      list.push(finding);
      byFile.set(finding.file, list);
      if (!ruleNotes.has(finding.rule)) ruleNotes.set(finding.rule, finding.message);
    }
    for (const [file, list] of byFile) {
      const rel = relative(item.dir, file);
      const shown = rel !== "" && !rel.startsWith("..") ? rel : file;
      console.error(`Brand check failed on ${shown} (fix these; hmziq-brand check reports them too):`);
      for (const finding of list) console.error(`  ${finding.line ?? 0}  ${finding.rule}  ${finding.snippet}`);
    }
  }
  printHookRules(ruleNotes);
  return failed ? 2 : 0;
}

export async function runHook(argv: string[], cwd: string): Promise<number> {
  let parsed: ReturnType<typeof parseCli>;
  try {
    parsed = parseCli(argv);
  } catch (error) {
    console.error(`${error instanceof Error ? error.message : String(error)}\n${hookUsage}`);
    return 2;
  }
  if (parsed.values.help) {
    console.log(hookUsage);
    return 0;
  }
  let files: string[];
  try {
    files = parsed.values.file?.length
      ? parsed.values.file.map((file) => resolve(cwd, file))
      : stdinFiles(readFileSync(0, "utf8"), cwd);
  } catch (error) {
    console.error(`hmziq-brand hook: ${error instanceof Error ? error.message : String(error)}\n${hookUsage}`);
    return 2;
  }
  const targets = [...new Set(files)].flatMap((file) => {
    if (!commentFile.test(file)) return [];
    try {
      const real = realpathSync(file);
      return statSync(real).isFile() ? [real] : [];
    } catch {
      return [];
    }
  });
  const cache = createScanCache();
  const gitCache = new Map<string, boolean>();
  try {
    const groups = await groupTargets(targets);
    const reports = await Promise.all(groups.map((group) => checkGroup(group, parsed.values.since, cache, gitCache)));
    return report(reports);
  } catch (error) {
    console.error(`hmziq-brand hook: ${error instanceof Error ? error.message : String(error)}`);
    return 2;
  }
}

export const hook: Command = {
  name: "hook",
  summary: "check the file an edit tool just wrote against the rules of the scope that owns it",
  usage: hookUsage,
  run: runHook,
};
