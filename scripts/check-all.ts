import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const CONCURRENCY = 6;

type Task = { name: string; command: readonly string[] };
type TaskResult = { name: string; code: number; ms: number; stdout: string; stderr: string };

const wave0: readonly Task[] = [
  { name: "ensure-built", command: ["bun", "scripts/ensure-built.ts"] },
  { name: "sync-kits", command: ["bun", "scripts/sync-kits.ts"] },
];

const wave1: readonly Task[] = [
  { name: "check:packed", command: ["bun", "run", "check:packed"] },
  { name: "test:svelte", command: ["bun", "run", "--filter", "@hmziqrs/brand-svelte", "test"] },
  { name: "typecheck:kit", command: ["bun", "run", "typecheck:kit"] },
  { name: "typecheck:site", command: ["bun", "run", "typecheck:site"] },
  { name: "test:check", command: ["bun", "run", "--filter", "@hmziqrs/brand-check", "test"] },
  { name: "check:fmt", command: ["bun", "fmt", "--no-script", "--check"] },
  {
    name: "oxlint",
    command: [
      "bun",
      "lint",
      "--no-script",
      "--type-aware",
      "--deny-warnings",
      "--report-unused-disable-directives-severity=error",
    ],
  },
  { name: "lint-brand", command: ["bun", "scripts/lint-brand.ts"] },
  { name: "check:i18n", command: ["bun", "run", "check:i18n"] },
  { name: "typecheck:ts", command: ["bun", "run", "typecheck:ts"] },
  { name: "typecheck:app", command: ["bun", "run", "typecheck:app"] },
  { name: "test:core", command: ["bun", "run", "--filter", "@hmziqrs/brand-core", "test"] },
  { name: "test:roster", command: ["bun", "run", "--filter", "@hmziqrs/brand-roster", "test"] },
  { name: "test:check:dist", command: ["bun", "run", "--filter", "@hmziqrs/brand-check", "test:dist"] },
  { name: "test:astro", command: ["bun", "run", "--filter", "@hmziqrs/brand-astro", "test"] },
  { name: "test:site", command: ["bun", "run", "--filter", "brand-site", "test"] },
  {
    name: "check:kit:svelte",
    command: [
      "bun",
      "run",
      "--cwd",
      "packages/brand-svelte",
      "svelte-check",
      "--tsconfig",
      "./tsconfig.json",
      "--fail-on-warnings",
    ],
  },
  {
    name: "check:kit:app",
    command: [
      "bun",
      "run",
      "--cwd",
      "boilerplates/svelte-app",
      "svelte-check",
      "--tsconfig",
      "./tsconfig.json",
      "--fail-on-warnings",
    ],
  },
  { name: "check:contrast", command: ["bun", "run", "check:contrast"] },
  { name: "check:assets", command: ["bun", "run", "check:assets"] },
  { name: "check:parity", command: ["bun", "run", "check:parity"] },
  { name: "check:registries", command: ["bun", "run", "check:registries"] },
  { name: "check:shader-posters", command: ["bun", "run", "check:shader-posters"] },
  { name: "check:docs", command: ["bun", "run", "check:docs"] },
  { name: "check:families", command: ["bun", "run", "check:families"] },
];

// why: check:a11y builds apps/site, and typecheck:site rewrites the same src/paraglide files.
const wave2: readonly Task[] = [
  { name: "check:markup", command: ["bun", "run", "check:markup"] },
  { name: "check:a11y", command: ["bun", "run", "check:a11y"] },
];

function formatMs(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

async function runTask(task: Task): Promise<TaskResult> {
  const started = performance.now();
  const proc = Bun.spawn([...task.command], { cwd: root, stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return { name: task.name, code, ms: performance.now() - started, stdout, stderr };
}

function reportTask(result: TaskResult): void {
  if (result.code === 0) {
    console.log(`PASS ${result.name} (${formatMs(result.ms)})`);
    return;
  }
  console.error(`FAIL ${result.name} (exit ${result.code}, ${formatMs(result.ms)})`);
  if (result.stdout) process.stderr.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
}

async function runSerial(tasks: readonly Task[]): Promise<{ results: TaskResult[]; ok: boolean }> {
  const results: TaskResult[] = [];
  for (const task of tasks) {
    const result = await runTask(task);
    results.push(result);
    reportTask(result);
    if (result.code !== 0) return { results, ok: false };
  }
  return { results, ok: true };
}

async function runPool(tasks: readonly Task[], concurrency: number): Promise<TaskResult[]> {
  const results: TaskResult[] = [];
  let index = 0;
  async function worker(): Promise<void> {
    while (index < tasks.length) {
      const task = tasks[index];
      index += 1;
      if (task === undefined) return;
      const result = await runTask(task);
      results.push(result);
      reportTask(result);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, tasks.length) }, () => worker()));
  return results;
}

function printSummary(results: readonly TaskResult[], totalMs: number): boolean {
  const passed = results.filter((result) => result.code === 0);
  const failed = results.filter((result) => result.code !== 0);
  console.log(`\nSummary: ${passed.length} passed, ${failed.length} failed in ${formatMs(totalMs)}`);
  if (failed.length > 0) {
    console.error(`Failed: ${failed.map((result) => result.name).join(", ")}`);
    return false;
  }
  return true;
}

const startedAll = performance.now();
const allResults: TaskResult[] = [];

const w0 = await runSerial(wave0);
allResults.push(...w0.results);
if (!w0.ok) {
  printSummary(allResults, performance.now() - startedAll);
  process.exit(1);
}

allResults.push(...(await runPool(wave1, CONCURRENCY)));
allResults.push(...(await runPool(wave2, 2)));

const ok = printSummary(allResults, performance.now() - startedAll);
process.exit(ok ? 0 : 1);
