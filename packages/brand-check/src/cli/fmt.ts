import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Command } from "./command.ts";
import type { ChildSetup } from "./tools.ts";
import { missingTool, parseJsonc, resolveTool, runChild, runPrepared, brandCheckRoot } from "./tools.ts";

export const fmtUsage = `Usage: hmziq-brand fmt [--check] [paths...] [options]

Runs Bun 1.5 native bun fmt (or oxfmt when installed or on Node) with the shared @hmziqrs/brand-check config.
  --check lists files that would change.
  A local .oxfmtrc.json or .oxfmtrc.jsonc is merged on top of the shared config;
  its ignorePatterns are added to the shared ones (dist, dist.next, dist.old, .astro, .svelte-kit, .expo, .turbo, .wrangler).
  A local oxfmt.config.* wins over the shared config.
  Extra options and paths go to bun fmt or oxfmt unchanged.

On Node, install oxfmt: bun add -D oxfmt`;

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
  const value: unknown = JSON.parse(readFileSync(join(brandCheckRoot(import.meta.url), "oxfmt.json"), "utf8"));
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
  const tool = resolveTool("oxfmt", "oxfmt", "fmt", cwd);
  if (tool === null) {
    console.error(missingTool("oxfmt", "bun add -D oxfmt"));
    return Promise.resolve(2);
  }
  const isBun = tool.kind === "bun";
  if (hasOwnConfig(argv) || (!isBun && moduleNames.some((name) => existsSync(join(cwd, name))))) {
    return runChild(tool.bin, [...tool.prefix, ...argv], cwd);
  }
  return runPrepared(tool.bin, cwd, () => {
    const setup = prepareFmt(argv, cwd, isBun);
    return typeof setup === "string" ? setup : { ...setup, args: [...tool.prefix, ...setup.args] };
  });
}

function prepareFmt(argv: readonly string[], cwd: string, isBun = false): ChildSetup | string {
  const local = readLocal(cwd);
  if (typeof local === "string") return local;
  const merged = mergeFmtConfig(readPreset(), local, [".hmziq-brand-oxfmt-*.json"]);
  const name = `.hmziq-brand-oxfmt-${process.pid}-${++tempCounter}.json`;
  const config = join(cwd, name);
  const { ignorePatterns, ...configWithoutIgnores } = merged;
  const written = isBun ? configWithoutIgnores : merged;
  writeFileSync(config, `${JSON.stringify(written, null, 2)}\n`);
  const ignoreArgs = isBun ? patterns(ignorePatterns).flatMap((pattern) => ["--ignore-pattern", pattern]) : [];
  const configArgs = isBun ? ["--config", config, ...ignoreArgs] : ["-c", config];
  return { args: [...configArgs, ...argv], cleanup: () => rmSync(config, { force: true }) };
}

export const fmt: Command = {
  name: "fmt",
  summary: "run bun fmt or oxfmt with the shared config",
  usage: fmtUsage,
  run: runFmt,
};
