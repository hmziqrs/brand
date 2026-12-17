export interface Command {
  name: string;
  summary: string;
  usage: string;
  run(argv: string[], cwd: string): Promise<number>;
}

export function usageError(error: unknown, usage: string): number {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`${message}\n\n${usage}`);
  return 2;
}
