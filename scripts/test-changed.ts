import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const sinceFlag = process.argv.indexOf("--since");
const baseRef = sinceFlag === -1 ? "HEAD" : process.argv[sinceFlag + 1];
if (!baseRef) throw new Error("--since needs a git ref");

function changedPaths(ref: string): string[] {
  const diff = Bun.spawnSync(["git", "diff", "--name-only", ref], { cwd: root, stdout: "pipe", stderr: "pipe" });
  const untracked = Bun.spawnSync(["git", "ls-files", "--others", "--exclude-standard"], {
    cwd: root,
    stdout: "pipe",
    stderr: "pipe",
  });
  return [
    ...new Set(
      [...diff.stdout.toString().split("\n"), ...untracked.stdout.toString().split("\n")]
        .map((line) => line.trim())
        .filter(Boolean),
    ),
  ];
}

function run(command: string[]): void {
  const result = Bun.spawnSync(command, { cwd: root, stdin: "inherit", stdout: "inherit", stderr: "inherit" });
  if (result.exitCode !== 0) process.exit(result.exitCode);
}

const files = changedPaths(baseRef);
if (files.length === 0) {
  console.log("test:changed: no changed files");
  process.exit(0);
}

const touchedCore = files.some((file) => file.startsWith("packages/brand-core/"));
const touchedRoster = files.some((file) => file.startsWith("packages/brand-roster/"));
const touchedCheck = files.some((file) => file.startsWith("packages/brand-check/") || file.startsWith("skills/"));
const touchedSvelte = files.some((file) => file.startsWith("packages/brand-svelte/"));
const touchedAstro = files.some((file) => file.startsWith("packages/brand-astro/"));
const touchedSite = files.some((file) => file.startsWith("apps/site/"));

const steps: string[][] = [];
if (touchedCore) steps.push(["bun", "run", "--filter", "@hmziqrs/brand-core", "test"]);
if (touchedRoster) steps.push(["bun", "run", "--filter", "@hmziqrs/brand-roster", "test"]);
if (touchedCheck || touchedRoster || touchedCore) {
  steps.push(["bun", "run", "--filter", "@hmziqrs/brand-check", "test"]);
}
if (touchedSvelte || touchedCore) steps.push(["bun", "run", "--filter", "@hmziqrs/brand-svelte", "test"]);
if (touchedAstro || touchedCore) {
  steps.push(["bun", "scripts/ensure-built.ts"]);
  steps.push(["bun", "run", "--filter", "@hmziqrs/brand-astro", "test"]);
}
if (touchedSite) steps.push(["bun", "run", "--filter", "brand-site", "test"]);

if (steps.length === 0) {
  console.log(`test:changed: no package test targets for ${files.length} changed file(s)`);
  process.exit(0);
}

for (const step of steps) run(step);
