import { spawn, spawnSync } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export function brandCheckRoot(metaUrl: string): string {
  for (const rel of ["..", "../.."]) {
    const dir = fileURLToPath(new URL(rel, metaUrl));
    if (existsSync(join(dir, "oxfmt.json"))) return dir;
  }
  return fileURLToPath(new URL("../..", metaUrl));
}

export function resolvePackageBin(packageName: string, binName: string, cwd: string): string | null {
  const manifest = tryResolve(packageName, cwd);
  if (manifest === null) return null;
  return readBin(manifest, binName);
}

export function hasPackage(packageName: string, cwd: string): boolean {
  return tryResolve(packageName, cwd) !== null;
}

export function packageVersion(packageName: string, cwd: string): string | null {
  const manifest = tryResolve(packageName, cwd);
  if (manifest === null) return null;
  try {
    const parsed = JSON.parse(readFileSync(manifest, "utf8")) as { version?: unknown };
    return typeof parsed.version === "string" ? parsed.version : "unknown";
  } catch {
    return "unknown";
  }
}

function tryResolve(packageName: string, base: string): string | null {
  try {
    return createRequire(join(resolve(base), "package.json")).resolve(`${packageName}/package.json`);
  } catch {
    return null;
  }
}

function readBin(manifest: string, binName: string): string | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(manifest, "utf8"));
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null || !("bin" in parsed)) return null;
  const bin = parsed.bin;
  if (typeof bin === "string") return join(dirname(manifest), bin);
  if (typeof bin !== "object" || bin === null) return null;
  const target = (bin as Record<string, unknown>)[binName];
  return typeof target === "string" ? join(dirname(manifest), target) : null;
}

export const runsOnBun = typeof process.versions.bun === "string";

export function foldersToGitRoot(cwd: string): string[] {
  const folders = [resolve(cwd)];
  for (;;) {
    const dir = folders.at(-1) ?? cwd;
    if (existsSync(join(dir, ".git"))) return folders;
    const parent = dirname(dir);
    if (parent === dir) return folders.slice(0, 1);
    folders.push(parent);
  }
}

export function declaresBun(dir: string): boolean {
  if (existsSync(join(dir, "bunfig.toml"))) return true;
  try {
    const parsed = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) as { packageManager?: unknown };
    return typeof parsed.packageManager === "string" && parsed.packageManager.startsWith("bun@");
  } catch {
    return false;
  }
}

export const isBunProject = (cwd: string): boolean => runsOnBun || foldersToGitRoot(cwd).some(declaresBun);

let bunOnPath: boolean | undefined;

function canRunBun(cwd: string): boolean {
  if (runsOnBun) return true;
  if (!isBunProject(cwd)) return false;
  bunOnPath ??= spawnSync("bun", ["--version"], { stdio: "ignore" }).status === 0;
  return bunOnPath;
}

export const programFor = (bin: string): string => (runsOnBun || isAbsolute(bin) ? process.execPath : "bun");

export type ResolvedTool = { kind: "bun" | "package"; bin: string; prefix: readonly string[] };

export function bunTool(command: "lint" | "fmt", cwd: string): ResolvedTool | null {
  return canRunBun(cwd) ? { kind: "bun", bin: command, prefix: ["--no-script"] } : null;
}

export function resolveTool(
  packageName: string,
  binName: string,
  bunCommand: "lint" | "fmt",
  cwd: string,
): ResolvedTool | null {
  const bin = resolvePackageBin(packageName, binName, cwd);
  if (bin !== null) return { kind: "package", bin, prefix: [] };
  return bunTool(bunCommand, cwd);
}

export function spawnBin(bin: string, { args, runtimeArgs = [] }: ChildSetup, cwd: string): ChildProcess {
  return spawn(programFor(bin), [...runtimeArgs, bin, ...args], { cwd, stdio: "inherit" });
}

const forwardedSignals = ["SIGINT", "SIGTERM", "SIGHUP"] as const;
const signalExitCodes: Partial<Record<NodeJS.Signals, number>> = { SIGHUP: 129, SIGINT: 130, SIGTERM: 143 };

export function waitForBin(child: ChildProcess): Promise<number> {
  return new Promise((resolveExit) => {
    child.on("error", (error) => {
      console.error(error.message);
      resolveExit(2);
    });
    child.on("close", (code, signal) =>
      resolveExit(code ?? (signal === null ? undefined : signalExitCodes[signal]) ?? 2),
    );
  });
}

export type ChildSetup = { args: readonly string[]; runtimeArgs?: readonly string[]; cleanup: () => void };

export function runChild(bin: string, args: readonly string[], cwd: string): Promise<number> {
  return runPrepared(bin, cwd, () => ({ args, cleanup: () => undefined }));
}

export async function runPrepared(
  bin: string,
  cwd: string,
  prepare: () => ChildSetup | string | Promise<ChildSetup | string>,
): Promise<number> {
  let cleanup = (): void => undefined;
  const cleanOnce = (): void => {
    const run = cleanup;
    cleanup = () => undefined;
    run();
  };
  let child: ChildProcess | undefined;
  let interruptedBy: NodeJS.Signals | undefined;
  const interruption = (): NodeJS.Signals | undefined => interruptedBy;
  const handlers = forwardedSignals.map((signal) => ({
    signal,
    handler: () => {
      interruptedBy = signal;
      child?.kill(signal);
    },
  }));
  for (const { signal, handler } of handlers) process.on(signal, handler);
  process.on("exit", cleanOnce);
  try {
    const setup = await prepare();
    if (typeof setup === "string") {
      console.error(setup);
      return 2;
    }
    cleanup = setup.cleanup;
    const early = interruption();
    if (early !== undefined) return signalExitCodes[early] ?? 2;
    child = spawnBin(bin, setup, cwd);
    return await waitForBin(child);
  } finally {
    for (const { signal, handler } of handlers) process.off(signal, handler);
    process.off("exit", cleanOnce);
    cleanOnce();
  }
}

export function missingTool(tool: string, install: string): string {
  return `${tool} is not installed. Install it with: ${install}`;
}

export function parseJsonc(text: string): unknown {
  return JSON.parse(dropTrailingCommas(stripComments(text)));
}

function stripComments(text: string): string {
  return text.replace(/"(?:\\.|[^"\\])*"|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (match) =>
    match.startsWith('"') ? match : "",
  );
}

function dropTrailingCommas(text: string): string {
  let out = "";
  let inString = false;
  let escaped = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i] ?? "";
    if (inString) {
      out += char;
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === `"`) inString = false;
      continue;
    }
    if (char === `"`) {
      inString = true;
      out += char;
      continue;
    }
    if (char === ",") {
      let next = i + 1;
      while (next < text.length && /\s/.test(text[next] ?? "")) next++;
      const following = text[next] ?? "";
      if (following === "}" || following === "]") continue;
    }
    out += char;
  }
  return out;
}

export function pagesDir(dir: string): string {
  const client = join(dir, "client");
  const ownPage = (): boolean => readdirSync(dir).some((name) => name.endsWith(".html"));
  return holdsHtml(client) && !ownPage() ? client : dir;
}

export function holdsHtml(dir: string): boolean {
  if (!existsSync(dir) || !statSync(dir).isDirectory()) return false;
  return readdirSync(dir, { withFileTypes: true }).some((entry) =>
    entry.isDirectory()
      ? !entry.name.startsWith(".") && entry.name !== "node_modules" && holdsHtml(join(dir, entry.name))
      : entry.name.endsWith(".html"),
  );
}
