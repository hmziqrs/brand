import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

type MessageSettings = { locales?: string[]; "plugin.inlang.messageFormat"?: { pathPattern?: string | string[] } };

export type MessageState = { inputs: string; output: string; inputsStat?: string; outputStat?: string };

export const stampFile = (projectDir: string): string => join(projectDir, "cache", "brand-messages.json");

function hashFiles(base: string, files: readonly string[]): string {
  const hash = createHash("sha256");
  for (const file of files) hash.update(relative(base, file)).update("\0").update(readFileSync(file)).update("\0");
  return hash.digest("hex");
}

function statFiles(base: string, files: readonly string[]): string | undefined {
  const hash = createHash("sha256");
  for (const file of files) {
    const stats = statSync(file, { throwIfNoEntry: false });
    if (!stats) return undefined;
    hash.update(relative(base, file)).update("\0").update(`${stats.size}:${stats.mtimeMs}`).update("\0");
  }
  return hash.digest("hex");
}

function collectFiles(projectDir: string, outdir: string): { base: string; inputs: string[]; output: string[] } {
  const base = dirname(projectDir);
  const settingsFile = join(projectDir, "settings.json");
  const settings = JSON.parse(readFileSync(settingsFile, "utf8")) as MessageSettings;
  const raw = settings["plugin.inlang.messageFormat"]?.pathPattern ?? [];
  const messages = (typeof raw === "string" ? [raw] : raw)
    .flatMap((pattern) => (settings.locales ?? []).map((locale) => resolve(base, pattern.replace("{locale}", locale))))
    .filter((file) => existsSync(file));
  const compiled = join(outdir, "messages");
  const names = existsSync(compiled)
    ? readdirSync(compiled)
        .filter((name) => name.endsWith(".js"))
        .toSorted()
    : [];
  return { base, inputs: [settingsFile, ...messages], output: names.map((name) => join(compiled, name)) };
}

export function messageState(projectDir: string, outdir: string): MessageState {
  const { base, inputs, output } = collectFiles(projectDir, outdir);
  const inputsStat = statFiles(base, inputs);
  const outputStat = statFiles(outdir, output);
  return {
    inputs: hashFiles(base, inputs),
    output: hashFiles(outdir, output),
    ...(inputsStat !== undefined ? { inputsStat } : {}),
    ...(outputStat !== undefined ? { outputStat } : {}),
  };
}

export function readStamps(projectDir: string): Record<string, MessageState> {
  try {
    return JSON.parse(readFileSync(stampFile(projectDir), "utf8")) as Record<string, MessageState>;
  } catch {
    return {};
  }
}

const keyOf = (projectDir: string, outdir: string): string => relative(dirname(projectDir), outdir);

export function messagesAreFresh(projectDir: string, outdir: string): boolean {
  const key = keyOf(projectDir, outdir);
  const stamps = readStamps(projectDir);
  const stamp = stamps[key];
  if (!stamp || !existsSync(join(outdir, "runtime.js"))) return false;
  const { base, inputs, output } = collectFiles(projectDir, outdir);
  const currentInputsStat = statFiles(base, inputs);
  const currentOutputStat = statFiles(outdir, output);
  if (
    stamp.inputsStat !== undefined &&
    stamp.outputStat !== undefined &&
    currentInputsStat === stamp.inputsStat &&
    currentOutputStat === stamp.outputStat
  ) {
    return true;
  }
  const fresh = stamp.inputs === hashFiles(base, inputs) && stamp.output === hashFiles(outdir, output);
  if (fresh && currentInputsStat !== undefined && currentOutputStat !== undefined) {
    try {
      const updated: Record<string, MessageState> = {
        ...stamps,
        [key]: { ...stamp, inputsStat: currentInputsStat, outputStat: currentOutputStat },
      };
      mkdirSync(dirname(stampFile(projectDir)), { recursive: true });
      writeFileSync(stampFile(projectDir), `${JSON.stringify(updated, null, 2)}\n`);
    } catch {}
  }
  return fresh;
}

export function stampMessages(projectDir: string, outdir: string): void {
  const stamps = { ...readStamps(projectDir), [keyOf(projectDir, outdir)]: messageState(projectDir, outdir) };
  mkdirSync(dirname(stampFile(projectDir)), { recursive: true });
  writeFileSync(stampFile(projectDir), `${JSON.stringify(stamps, null, 2)}\n`);
}
