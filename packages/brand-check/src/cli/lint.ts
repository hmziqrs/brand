import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { Command } from "./command.ts";
import { hasPackage, missingTool, parseJsonc, resolvePackageBin, runBin } from "./tools.ts";

export const lintUsage = `Usage: hmziq-brand lint [paths...] [oxlint options]

Runs oxlint with the @hmziq/brand-check preset.
  --type-aware is passed when oxlint-tsgolint is installed.
  --deny-warnings and --report-unused-disable-directives-severity=error are always passed.
  A local oxlint.config.* or .oxlintrc.json is layered on top of the preset.
  Extra options and paths go to oxlint unchanged.

Install oxlint (and optionally oxlint-tsgolint): bun add -D oxlint oxlint-tsgolint`;

type Consumer = { kind: "json"; path: string; value: unknown } | { kind: "module"; path: string };

const moduleNames = ["oxlint.config.ts", "oxlint.config.mts", "oxlint.config.cts", "oxlint.config.js", "oxlint.config.mjs", "oxlint.config.cjs"];
const jsonNames = [".oxlintrc.json", ".oxlintrc.jsonc"];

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

const presetUrl = (path: string): string => pathToFileURL(fileURLToPath(new URL(`../../${path}`, import.meta.url))).href;

function wrapperSource(consumer: Consumer | null): string {
  const lines = [
    `import base from ${JSON.stringify(presetUrl("oxlint.js"))};`,
    `import typeAware from ${JSON.stringify(presetUrl("oxlint/type-aware.js"))};`,
  ];
  if (consumer !== null && consumer.kind === "module") {
    lines.push(`import consumer from ${JSON.stringify(pathToFileURL(resolve(consumer.path)).href)};`);
  } else if (consumer !== null) {
    lines.push(`const consumer = ${JSON.stringify(consumer.value)};`);
  }
  lines.push(`export default { extends: [base, typeAware, ${consumer === null ? "{}" : "consumer"}] };`);
  return `${lines.join("\n")}\n`;
}

function oxlintArgs(config: string, name: string, cwd: string, argv: readonly string[]): string[] {
  const args = ["--deny-warnings", "--report-unused-disable-directives-severity=error"].filter(
    (flag) => !argv.includes(flag) && !(flag.startsWith("--report-unused") && argv.some((arg) => arg.startsWith("--report-unused"))),
  );
  args.push("--ignore-pattern", name);
  if (hasPackage("oxlint-tsgolint", cwd) && !argv.includes("--type-aware")) args.push("--type-aware");
  return [...args, "-c", config, ...argv];
}

export function runLint(argv: string[], cwd: string): number {
  if (argv[0] === "-h" || argv[0] === "--help") {
    console.log(lintUsage);
    return 0;
  }
  const bin = resolvePackageBin("oxlint", "oxlint", cwd);
  if (bin === null) {
    console.error(missingTool("oxlint", "bun add -D oxlint"));
    return 2;
  }
  let consumer: Consumer | null;
  try {
    consumer = findConsumer(cwd);
  } catch (error) {
    console.error(`Could not read the oxlint config: ${error instanceof Error ? error.message : String(error)}`);
    return 2;
  }
  const name = `.hmziq-brand-oxlint-${process.pid}.mjs`;
  const config = join(cwd, name);
  writeFileSync(config, wrapperSource(consumer));
  try {
    return runBin(bin, oxlintArgs(config, name, cwd, argv), cwd);
  } finally {
    rmSync(config, { force: true });
  }
}

export const lint: Command = {
  name: "lint",
  summary: "run oxlint with the shared preset",
  usage: lintUsage,
  run: (argv, cwd) => Promise.resolve(runLint(argv, cwd)),
};
