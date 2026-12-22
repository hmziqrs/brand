import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

type MessageSettings = { locales?: string[]; "plugin.inlang.messageFormat"?: { pathPattern?: string | string[] } };

export type MessageState = { inputs: string; output: string };

export const stampFile = (projectDir: string): string => join(projectDir, "cache", "brand-messages.json");

function hashFiles(base: string, files: readonly string[]): string {
  const hash = createHash("sha256");
  for (const file of files) hash.update(relative(base, file)).update("\0").update(readFileSync(file)).update("\0");
  return hash.digest("hex");
}

export function messageState(projectDir: string, outdir: string): MessageState {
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
  return {
    inputs: hashFiles(base, [settingsFile, ...messages]),
    output: hashFiles(
      outdir,
      names.map((name) => join(compiled, name)),
    ),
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
  const stamp = readStamps(projectDir)[keyOf(projectDir, outdir)];
  if (!stamp || !existsSync(join(outdir, "runtime.js"))) return false;
  const now = messageState(projectDir, outdir);
  return stamp.inputs === now.inputs && stamp.output === now.output;
}

export function stampMessages(projectDir: string, outdir: string): void {
  const stamps = { ...readStamps(projectDir), [keyOf(projectDir, outdir)]: messageState(projectDir, outdir) };
  mkdirSync(dirname(stampFile(projectDir)), { recursive: true });
  writeFileSync(stampFile(projectDir), `${JSON.stringify(stamps, null, 2)}\n`);
}
