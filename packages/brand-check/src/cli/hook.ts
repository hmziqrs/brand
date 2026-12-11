import { execFileSync, spawnSync } from "node:child_process";
import type { SpawnSyncReturns } from "node:child_process";
import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { parseArgs } from "node:util";
import { checkSource } from "../../index.ts";
import { ConfigError, findConfig, missingStylesheet, resolveScopes, scopeExemption } from "../config.ts";
import type { LoadedConfig, ResolvedScope } from "../config.ts";
import type { Finding, SourceRule } from "../types.ts";
import type { Command } from "./command.ts";
import { prepareLint } from "./lint.ts";

export const hookUsage = `Usage: hmziq-brand hook [options]

Checks the files an edit tool just wrote against the brand rules of every scope that owns them,
and runs oxlint on them with the same preset and flags as hmziq-brand lint
(--type-aware when oxlint-tsgolint is installed).
Without --file, reads Claude Code PostToolUse JSON from stdin.

Options:
  --file <path>   check this file (repeatable); skips stdin
  --since <rev>   comments and suppressions report only what is new since this git revision
                  (default: HEAD, or the config's since)
  -h, --help      show this

Exit 2 with findings on stderr when an edited file breaks a rule. Exit 0 when clean or outside every scope.`;

type Json = Record<string, unknown>;

const isRecord = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const sourceFile = /\.(?:tsx?|css|astro|svelte)$/;
const lintFile = /\.(?:[cm]?[jt]sx?|svelte|astro)$/;
const commentFile = /\.(?:[cm]?[jt]sx?|css|astro|svelte|html)$/;

const under = (parent: string, child: string): boolean =>
  child === parent || child.startsWith(parent.endsWith(sep) ? parent : `${parent}${sep}`);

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

async function oxlint(file: string, cwd: string): Promise<string | null> {
  const bin = findOxlint(dirname(file));
  if (bin === null) return null;
  const setup = await prepareLint([file], cwd);
  if (typeof setup === "string") return `oxlint failed on ${file}:\n${setup}`;
  let result: SpawnSyncReturns<string>;
  try {
    result = spawnSync(bin, setup.args, {
      cwd,
      encoding: "utf8",
      shell: process.platform === "win32" && bin.endsWith(".cmd"),
    });
  } finally {
    setup.cleanup();
  }
  if (result.status === 0) return null;
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();
  const reason = result.error?.message ?? output;
  return `oxlint failed on ${file}${reason ? `:\n${reason}` : ""}`;
}

function gitHas(dir: string, rev: string): boolean {
  try {
    execFileSync("git", ["rev-parse", "--verify", "--quiet", rev], { cwd: dir, stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function applicable(scope: ResolvedScope, file: string): SourceRule[] {
  return scope.sourceRules.filter((rule) => {
    if (rule === "classes") return scope.stylesheet.length > 0;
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

type Report = { file: string; dir: string; findings: readonly Finding[]; oxlint?: string };

async function checkFile(file: string, since: string | undefined): Promise<Report | null> {
  const loaded: LoadedConfig | null = await findConfig(file);
  if (loaded === null) return null;
  const owners = resolveScopes(loaded).filter((scope) => scope.paths.some((path) => under(path, file)));
  if (owners.length === 0) return null;
  const defaultSince = since ?? (gitHas(loaded.dir, "HEAD") ? "HEAD" : undefined);
  const [failure, scopeFindings] = await Promise.all([
    lintFile.test(file) ? oxlint(file, loaded.dir) : Promise.resolve(null),
    Promise.all(
      owners.map((scope) => {
        const rules = applicable(scope, file);
        if (rules.length === 0) return Promise.resolve<Finding[]>([]);
        if (rules.includes("classes")) {
          const missing = missingStylesheet(scope.stylesheet);
          if (missing !== undefined)
            throw new ConfigError(scope.config, `scope "${scope.name}" stylesheet does not exist: ${missing}`);
        }
        return checkSource([file], {
          rules,
          exempt: scopeExemption(scope),
          cwd: scope.dir,
          stylesheet: scope.stylesheet.length > 0 ? scope.stylesheet : undefined,
          defines: scope.defines.length > 0 ? scope.defines : undefined,
          since: since ?? scope.since ?? defaultSince,
        });
      }),
    ),
  ]);
  const findings = scopeFindings.flat();
  return { file, dir: loaded.dir, findings, ...(failure !== null ? { oxlint: failure } : {}) };
}

function report(reports: readonly Report[]): number {
  const seen = new Set<string>();
  let failed = false;
  for (const item of reports) {
    if (item.oxlint !== undefined) failed = true;
    const findings = item.findings.filter((finding) => {
      const key = `${finding.rule}:${finding.file}:${finding.line ?? 0}:${finding.snippet}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    if (findings.length === 0) {
      if (item.oxlint !== undefined) console.error(item.oxlint);
      continue;
    }
    failed = true;
    const rel = relative(item.dir, item.file);
    const shown = rel !== "" && !rel.startsWith("..") ? rel : item.file;
    if (item.oxlint !== undefined) console.error(item.oxlint);
    console.error(`Brand check failed on ${shown} (fix these; hmziq-brand check reports them too):`);
    for (const finding of findings)
      console.error(`  ${finding.line ?? 0}  ${finding.rule}  ${finding.snippet}  (${finding.message})`);
  }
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
  const reports: Report[] = [];
  for (const file of targets) {
    try {
      const item = await checkFile(file, parsed.values.since);
      if (item !== null) reports.push(item);
    } catch (error) {
      console.error(`hmziq-brand hook: ${error instanceof Error ? error.message : String(error)}`);
      return 2;
    }
  }
  return report(reports);
}

export const hook: Command = {
  name: "hook",
  summary: "check the file an edit tool just wrote against the rules of the scope that owns it",
  usage: hookUsage,
  run: runHook,
};
