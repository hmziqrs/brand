export interface Command {
  name: string;
  summary: string;
  usage: string;
  run(argv: string[], cwd: string): Promise<number>;
}
