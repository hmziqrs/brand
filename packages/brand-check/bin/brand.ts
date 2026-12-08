import { check } from "../src/cli/check.ts";
import { contrast } from "../src/cli/contrast.ts";
import type { Command } from "../src/cli/command.ts";
import { hook } from "../src/cli/hook.ts";

const commands: readonly Command[] = [check, contrast, hook];

const usage = `Usage: hmziq-brand <command> [paths...] [options]

Checks the hmziq brand rules.

Commands:
${commands.map((command) => `  ${command.name.padEnd(8)}  ${command.summary}`).join("\n")}

Run hmziq-brand <command> --help for a command's options.
Exit 1 when any finding is an error, 2 for usage and config errors.`;

function main(argv: string[]): Promise<number> {
  const name = argv[0];
  if (name === "-h" || name === "--help") {
    console.log(usage);
    return Promise.resolve(0);
  }
  const command = commands.find((candidate) => candidate.name === name);
  if (command === undefined) {
    console.error(`Unknown command ${name ?? "(none)"}\n\n${usage}`);
    return Promise.resolve(2);
  }
  return command.run(argv.slice(1), process.cwd());
}

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (error: unknown) => {
    console.error(error);
    process.exit(2);
  },
);
