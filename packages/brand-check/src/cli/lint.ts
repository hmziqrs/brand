import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, extname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { Command } from "./command.ts";
import { bunfigLintHeader, lintBunfig } from "./bunfig.ts";
import {
  brandCheckRoot,
  foldersToGitRoot,
  hasPackage,
  missingTool,
  parseJsonc,
  resolveTool,
  runPrepared,
  type ResolvedTool,
} from "./tools.ts";

export const lintUsage = `Usage: hmziq-brand lint [paths...] [options]

Runs Bun 1.5 native bun lint (or oxlint when installed or on Node) with the @hmziqrs/brand-check preset.
  --type-aware and the type-aware preset are always enabled under Bun, or added when oxlint-tsgolint is installed.
  --deny-warnings and --report-unused-disable-directives-severity=error are always passed.
  A local oxlint.config.* that already extends the preset is passed with -c as it is;
  any other local oxlint.config.* or .oxlintrc.json is layered on top of the preset.
  Extra options and paths go to bun lint or oxlint unchanged.

On Node, install oxlint (and optionally oxlint-tsgolint): bun add -D oxlint oxlint-tsgolint`;

type Consumer = { kind: "json"; path: string; value: unknown } | { kind: "module"; path: string };
type Preset = { url: string; config: unknown };

export type LintSetup = { args: string[]; runtimeArgs?: string[]; cleanup: () => void };

const moduleNames = [
  "oxlint.config.ts",
  "oxlint.config.mts",
  "oxlint.config.cts",
  "oxlint.config.js",
  "oxlint.config.mjs",
  "oxlint.config.cjs",
];
const jsonNames = [".oxlintrc.json", ".oxlintrc.jsonc"];
const typescriptExtensions = new Set([".ts", ".mts", ".cts"]);
let tempCounter = 0;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const message = (error: unknown): string => (error instanceof Error ? error.message : String(error));

function findConsumer(cwd: string): Consumer | null {
  for (const name of moduleNames) {
    const path = join(cwd, name);
    if (existsSync(path)) return { kind: "module", path };
  }
  for (const name of jsonNames) {
    const path = join(cwd, name);
    if (!existsSync(path)) continue;
    return { kind: "json", path, value: parseJsonc(readFileSync(path, "utf8")) };
  }
  return null;
}

export function typescriptConfigError(path: string, typescript: unknown): string | null {
  if (!typescriptExtensions.has(extname(path)) || typescript) return null;
  return `${basename(path)} needs Node >=22.18 for type stripping; upgrade Node or use oxlint.config.mjs`;
}

const hasOwnConfig = (argv: readonly string[]): boolean =>
  argv.some((arg) => arg === "-c" || arg.startsWith("-c=") || arg === "--config" || arg.startsWith("--config="));

const presetUrl = (path: string): string => pathToFileURL(join(brandCheckRoot(import.meta.url), path)).href;

const sameConfig = (a: unknown, b: unknown): boolean => a === b || JSON.stringify(a) === JSON.stringify(b);

export function extendsPreset(config: unknown, preset: unknown, depth = 0): boolean {
  if (!isRecord(config) || depth > 8 || !Array.isArray(config.extends)) return false;
  return config.extends.some((entry: unknown) => sameConfig(entry, preset) || extendsPreset(entry, preset, depth + 1));
}

async function importDefault(url: string): Promise<unknown> {
  const loaded: unknown = await import(url);
  return isRecord(loaded) && "default" in loaded ? loaded.default : loaded;
}

export function lintPresets(cwd: string, includeTypeAware = hasPackage("oxlint-tsgolint", cwd)): Promise<Preset[]> {
  const urls = [presetUrl("oxlint.js"), ...(includeTypeAware ? [presetUrl("oxlint/type-aware.js")] : [])];
  return Promise.all(urls.map(async (url) => ({ url, config: await importDefault(url) })));
}

export function wrapperSource(presets: readonly Preset[], consumer: Consumer | null): string {
  const names = presets.map((_, index) => `preset${index}`);
  const lines = presets.map((preset, index) => `import ${names[index]} from ${JSON.stringify(preset.url)};`);
  if (consumer !== null && consumer.kind === "module") {
    lines.push(`import consumer from ${JSON.stringify(pathToFileURL(resolve(consumer.path)).href)};`);
  } else if (consumer !== null) {
    lines.push(`const consumer = ${JSON.stringify(consumer.value)};`);
  }
  lines.push(`export default { extends: [${[...names, ...(consumer === null ? [] : ["consumer"])].join(", ")}] };`);
  return `${lines.join("\n")}\n`;
}

async function missingPresets(presets: readonly Preset[], consumer: Consumer | null): Promise<Preset[]> {
  if (consumer === null || consumer.kind === "json") return [...presets];
  let config: unknown;
  try {
    config = await importDefault(pathToFileURL(resolve(consumer.path)).href);
  } catch {
    return [...presets];
  }
  return presets.filter((preset) => !extendsPreset(config, preset.config));
}

async function loadConsumerConfig(
  consumer: Consumer | null,
): Promise<{ loaded: unknown; missingOxlint: boolean } | string> {
  if (consumer === null) return { loaded: undefined, missingOxlint: false };
  if (consumer.kind === "json") return { loaded: consumer.value, missingOxlint: false };
  try {
    return { loaded: await importDefault(pathToFileURL(resolve(consumer.path)).href), missingOxlint: false };
  } catch (error) {
    const text = message(error);
    if (text.includes("Cannot find package 'oxlint'")) return { loaded: undefined, missingOxlint: true };
    return `Could not load ${basename(consumer.path)}: ${text}`;
  }
}

function baseArgs(cwd: string, argv: readonly string[], isBun = false): string[] {
  const args = ["--deny-warnings", "--report-unused-disable-directives-severity=error"].filter(
    (flag) =>
      !argv.includes(flag) &&
      !(flag.startsWith("--report-unused") && argv.some((arg) => arg.startsWith("--report-unused"))),
  );
  args.push("--ignore-pattern", "**/node_modules/**");
  if ((isBun || hasPackage("oxlint-tsgolint", cwd)) && !argv.includes("--type-aware")) args.push("--type-aware");
  return args;
}

function readConsumer(cwd: string): Consumer | string | null {
  let consumer: Consumer | null;
  try {
    consumer = findConsumer(cwd);
  } catch (error) {
    return `Could not read the oxlint config: ${message(error)}`;
  }
  if (consumer === null || consumer.kind === "json") return consumer;
  return typescriptConfigError(consumer.path, process.features.typescript) ?? consumer;
}

export async function prepareLint(argv: readonly string[], cwd: string): Promise<LintSetup | string> {
  const args = baseArgs(cwd, argv);
  const none = (): void => undefined;
  if (hasOwnConfig(argv)) return { args: [...args, ...argv], cleanup: none };
  const consumer = readConsumer(cwd);
  if (typeof consumer === "string") return consumer;
  const missing = await missingPresets(await lintPresets(cwd), consumer);
  if (consumer !== null && consumer.kind === "module" && missing.length === 0) {
    return { args: [...args, "-c", consumer.path, ...argv], cleanup: none };
  }
  const name = `.hmziq-brand-oxlint-${process.pid}-${++tempCounter}.mjs`;
  const config = join(cwd, name);
  writeFileSync(config, wrapperSource(missing, consumer));
  return {
    args: [...args, "--ignore-pattern", ".hmziq-brand-oxlint-*.mjs", "-c", config, ...argv],
    cleanup: () => rmSync(config, { force: true }),
  };
}

const mergedObjectKeys = ["rules", "settings", "env", "globals", "categories"] as const;
const uniqueArrayKeys = ["plugins", "ignorePatterns"] as const;

function mergeArrayField(target: Record<string, unknown>, key: string, value: unknown): void {
  if (!Array.isArray(value)) return;
  const current = Array.isArray(target[key]) ? target[key] : [];
  target[key] = key === "overrides" ? [...current, ...value] : [...new Set([...current, ...value])];
}

function mergeLintObject(target: Record<string, unknown>, source: Record<string, unknown>): void {
  for (const key of mergedObjectKeys) {
    const value = source[key];
    if (isRecord(value)) target[key] = { ...(isRecord(target[key]) ? target[key] : {}), ...value };
    else if (value !== undefined) target[key] = value;
  }
  for (const key of [...uniqueArrayKeys, "overrides"]) mergeArrayField(target, key, source[key]);
}

function flattenLintConfig(config: unknown, into: Record<string, unknown>, depth = 0): void {
  if (!isRecord(config) || depth > 8) return;
  if (Array.isArray(config.extends)) {
    for (const parent of config.extends) flattenLintConfig(parent, into, depth + 1);
  }
  mergeLintObject(into, config);
}

export function lintingBunfig(cwd: string): string | undefined {
  return foldersToGitRoot(cwd)
    .map((dir) => join(dir, "bunfig.toml"))
    .find((file) => existsSync(file) && bunfigLintHeader.test(readFileSync(file, "utf8")));
}

export function prepareNativeLint(argv: readonly string[], cwd: string): LintSetup {
  const args = [...baseArgs(cwd, argv, true), ...argv];
  const bunfig = lintingBunfig(cwd);
  if (bunfig !== undefined) return { args, runtimeArgs: [`--config=${bunfig}`], cleanup: () => undefined };
  const config = join(cwd, `.hmziq-brand-bunfig-${process.pid}-${++tempCounter}.toml`);
  writeFileSync(config, lintBunfig());
  return { args, runtimeArgs: [`--config=${config}`], cleanup: () => rmSync(config, { force: true }) };
}

export async function prepareBunLint(argv: readonly string[], cwd: string): Promise<LintSetup | string> {
  const args = baseArgs(cwd, argv, true);
  const none = (): void => undefined;
  if (hasOwnConfig(argv)) return { args: [...args, ...argv], cleanup: none };
  const consumer = readConsumer(cwd);
  if (typeof consumer === "string") return consumer;
  const consumerData = await loadConsumerConfig(consumer);
  if (typeof consumerData === "string") return consumerData;
  if (consumerData.missingOxlint) return { args: [...args, ...argv], cleanup: none };
  const presets = await lintPresets(cwd, true);
  const missing =
    consumer !== null && consumer.kind === "module"
      ? presets.filter((preset) => !extendsPreset(consumerData.loaded, preset.config))
      : presets;
  const merged: Record<string, unknown> = {};
  for (const preset of missing) flattenLintConfig(preset.config, merged);
  if (consumerData.loaded !== undefined) flattenLintConfig(consumerData.loaded, merged);
  const name = `.hmziq-brand-oxlint-${process.pid}-${++tempCounter}.json`;
  const config = join(cwd, name);
  writeFileSync(config, `${JSON.stringify(merged, null, 2)}\n`);
  return {
    args: [...args, "--ignore-pattern", ".hmziq-brand-oxlint-*.json", "-c", config, ...argv],
    cleanup: () => rmSync(config, { force: true }),
  };
}

export const isComponent = (file: string): boolean => /\.(?:astro|svelte)$/.test(file);
const onlyComponents = ["--no-error-on-unmatched-pattern", "--ignore-pattern", "**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}"];

export const hasOxlintConfig = (cwd: string): boolean =>
  [...moduleNames, ...jsonNames].some((name) => existsSync(join(cwd, name)));

async function runBunLint(tool: ResolvedTool, argv: readonly string[], cwd: string): Promise<number> {
  const pass = (prepare: () => LintSetup | string | Promise<LintSetup | string>): Promise<number> =>
    runPrepared(tool.bin, cwd, async () => {
      const setup = await prepare();
      return typeof setup === "string" ? setup : { ...setup, args: [...tool.prefix, ...setup.args] };
    });
  if (hasOwnConfig(argv) || hasOxlintConfig(cwd)) return pass(() => prepareBunLint(argv, cwd));
  // why: bun lint skips .astro and .svelte files, and with -c it rejects a tsconfig.json that has contentMappers.
  const scripts = await pass(() => prepareNativeLint(["--no-error-on-unmatched-pattern", ...argv], cwd));
  const components = await pass(() => prepareBunLint([...onlyComponents, ...argv], cwd));
  return Math.max(scripts, components);
}

export function runLint(argv: string[], cwd: string): Promise<number> {
  if (argv[0] === "-h" || argv[0] === "--help") {
    console.log(lintUsage);
    return Promise.resolve(0);
  }
  const tool = resolveTool("oxlint", "oxlint", "lint", cwd);
  if (tool === null) {
    console.error(missingTool("oxlint", "bun add -D oxlint"));
    return Promise.resolve(2);
  }
  if (tool.kind === "bun") return runBunLint(tool, argv, cwd);
  return runPrepared(tool.bin, cwd, async () => {
    const setup = await prepareLint(argv, cwd);
    return typeof setup === "string" ? setup : { ...setup, args: [...tool.prefix, ...setup.args] };
  });
}

export const lint: Command = {
  name: "lint",
  summary: "run bun lint or oxlint with the shared preset",
  usage: lintUsage,
  run: runLint,
};
