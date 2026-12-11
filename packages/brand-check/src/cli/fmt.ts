import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Command } from "./command.ts";
import type { ChildSetup } from "./tools.ts";
import { missingTool, parseJsonc, resolvePackageBin, runChild, runPrepared } from "./tools.ts";

export const fmtUsage = `Usage: hmziq-brand fmt [--check] [paths...] [oxfmt options]

Runs oxfmt with the shared @hmziqrs/brand-check config.
  --check lists files that would change.
  A local .oxfmtrc.json or .oxfmtrc.jsonc is merged on top of the shared config;
  its ignorePatterns are added to the shared ones (dist, .astro, .expo, .turbo, .wrangler).
  A local oxfmt.config.* wins over the shared config.
  Extra options and paths go to oxfmt unchanged.

Install oxfmt: bun add -D oxfmt`;

type Json = Record<string, unknown>;

const jsonNames = [".oxfmtrc.json", ".oxfmtrc.jsonc"];
const moduleNames = [
  "oxfmt.config.ts",
  "oxfmt.config.mts",
  "oxfmt.config.cts",
  "oxfmt.config.js",
  "oxfmt.config.mjs",
  "oxfmt.config.cjs",
];

const isRecord = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const hasOwnConfig = (argv: readonly string[]): boolean =>
  argv.some((arg) => arg === "-c" || arg.startsWith("-c=") || arg === "--config" || arg.startsWith("--config="));
const patterns = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
let tempCounter = 0;

export function readPreset(): Json {
  const value: unknown = JSON.parse(readFileSync(fileURLToPath(new URL("../../oxfmt.json", import.meta.url)), "utf8"));
  return isRecord(value) ? value : {};
}

export function mergeFmtConfig(preset: Json, local: Json, extraIgnores: readonly string[] = []): Json {
  const ignorePatterns = [
    ...new Set([...patterns(preset.ignorePatterns), ...patterns(local.ignorePatterns), ...extraIgnores]),
  ];
  return { ...preset, ...local, ignorePatterns };
}

function readLocal(cwd: string): Json | string {
  const name = jsonNames.find((candidate) => existsSync(join(cwd, candidate)));
  if (name === undefined) return {};
  let value: unknown;
  try {
    value = parseJsonc(readFileSync(join(cwd, name), "utf8"));
  } catch (error) {
    return `Could not read ${name}: ${error instanceof Error ? error.message : String(error)}`;
  }
  return isRecord(value) ? value : `${name} must be a JSON object`;
}

export function runFmt(argv: string[], cwd: string): Promise<number> {
  if (argv[0] === "-h" || argv[0] === "--help") {
    console.log(fmtUsage);
    return Promise.resolve(0);
  }
  const bin = resolvePackageBin("oxfmt", "oxfmt", cwd);
  if (bin === null) {
    console.error(missingTool("oxfmt", "bun add -D oxfmt"));
    return Promise.resolve(2);
  }
  if (hasOwnConfig(argv) || moduleNames.some((name) => existsSync(join(cwd, name)))) return runChild(bin, argv, cwd);
  return runPrepared(bin, cwd, () => prepareFmt(argv, cwd));
}

function prepareFmt(argv: readonly string[], cwd: string): ChildSetup | string {
  const local = readLocal(cwd);
  if (typeof local === "string") return local;
  const name = `.hmziq-brand-oxfmt-${process.pid}-${++tempCounter}.json`;
  const config = join(cwd, name);
  writeFileSync(
    config,
    `${JSON.stringify(mergeFmtConfig(readPreset(), local, [".hmziq-brand-oxfmt-*.json"]), null, 2)}\n`,
  );
  return { args: ["-c", config, ...argv], cleanup: () => rmSync(config, { force: true }) };
}

export const fmt: Command = {
  name: "fmt",
  summary: "run oxfmt with the shared config",
  usage: fmtUsage,
  run: runFmt,
};
