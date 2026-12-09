import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Command } from "./command.ts";
import { missingTool, resolvePackageBin, runBin } from "./tools.ts";

export const fmtUsage = `Usage: hmziq-brand fmt [--check] [paths...] [oxfmt options]

Runs oxfmt with the shared @hmziqrs/brand-check config.
  --check lists files that would change.
  A local .oxfmtrc.json, .oxfmtrc.jsonc or oxfmt.config.* wins over the shared config.
  Extra options and paths go to oxfmt unchanged.

Install oxfmt: bun add -D oxfmt`;

const configNames = [".oxfmtrc.json", ".oxfmtrc.jsonc", "oxfmt.config.ts", "oxfmt.config.mts", "oxfmt.config.cts", "oxfmt.config.js", "oxfmt.config.mjs", "oxfmt.config.cjs"];

const hasConfig = (cwd: string): boolean => configNames.some((name) => existsSync(join(cwd, name)));
const hasOwnConfig = (argv: readonly string[]): boolean => argv.some((arg) => arg === "-c" || arg.startsWith("--config"));

export function runFmt(argv: string[], cwd: string): number {
  if (argv[0] === "-h" || argv[0] === "--help") {
    console.log(fmtUsage);
    return 0;
  }
  const bin = resolvePackageBin("oxfmt", "oxfmt", cwd);
  if (bin === null) {
    console.error(missingTool("oxfmt", "bun add -D oxfmt"));
    return 2;
  }
  const preset = fileURLToPath(new URL("../../oxfmt.json", import.meta.url));
  const shared = !hasConfig(cwd) && !hasOwnConfig(argv);
  return runBin(bin, [...(shared ? ["-c", preset] : []), ...argv], cwd);
}

export const fmt: Command = {
  name: "fmt",
  summary: "run oxfmt with the shared config",
  usage: fmtUsage,
  run: (argv, cwd) => Promise.resolve(runFmt(argv, cwd)),
};
