import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";

export function resolvePackageBin(packageName: string, binName: string, cwd: string): string | null {
  const manifest = tryResolve(packageName, cwd);
  if (manifest === null) return null;
  return readBin(manifest, binName);
}

export function hasPackage(packageName: string, cwd: string): boolean {
  return tryResolve(packageName, cwd) !== null;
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

export function spawnBin(bin: string, args: readonly string[], cwd: string): ChildProcess {
  return spawn(process.execPath, [bin, ...args], { cwd, stdio: "inherit" });
}

export function waitForBin(child: ChildProcess): Promise<number> {
  return new Promise((resolveExit) => {
    child.on("error", (error) => {
      console.error(error.message);
      resolveExit(2);
    });
    child.on("close", (code, signal) => resolveExit(code ?? (signal === "SIGINT" ? 130 : signal === "SIGTERM" ? 143 : 2)));
  });
}

export async function runChild(bin: string, args: readonly string[], cwd: string, cleanup: () => void = () => undefined): Promise<number> {
  const child = spawnBin(bin, args, cwd);
  const handlers = (["SIGINT", "SIGTERM"] as const).map((signal) => ({ signal, handler: () => child.kill(signal) }));
  for (const { signal, handler } of handlers) process.once(signal, handler);
  try {
    return await waitForBin(child);
  } finally {
    for (const { signal, handler } of handlers) process.off(signal, handler);
    cleanup();
  }
}

export function missingTool(tool: string, install: string): string {
  return `${tool} is not installed. Install it with: ${install}`;
}

export function parseJsonc(text: string): unknown {
  return JSON.parse(dropTrailingCommas(stripComments(text)));
}

function stripComments(text: string): string {
  return text.replace(/"(?:\\.|[^"\\])*"|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (match) => (match.startsWith('"') ? match : ""));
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
