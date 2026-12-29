import type { Finding } from "../types.ts";

export interface Command {
  name: string;
  summary: string;
  usage: string;
  run(argv: string[], cwd: string): Promise<number>;
}

export type LevelledFinding = Finding & { level: "warning" | "error" };

export function dedupeFindings(findings: readonly LevelledFinding[]): LevelledFinding[] {
  const seen = new Map<string, LevelledFinding>();
  for (const finding of findings) {
    const key = `${finding.rule}:${finding.file}:${finding.line ?? 0}:${finding.snippet}`;
    const previous = seen.get(key);
    if (previous === undefined || (previous.level === "warning" && finding.level === "error")) seen.set(key, finding);
  }
  return [...seen.values()];
}

export function usageError(error: unknown, usage: string): number {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`${message}\n\n${usage}`);
  return 2;
}
