import { cpus } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const CONCURRENCY = process.env.CI === "true" ? Math.max(2, Math.min(3, cpus().length)) : 6;

type Task = {
  name: string;
  command?: readonly string[];
  steps?: readonly (readonly string[])[];
  cwd?: string;
  deps?: readonly string[];
};
type TaskResult = { name: string; code: number; ms: number; stdout: string; stderr: string };

const wave0: readonly Task[] = [
  { name: "ensure-built", command: ["bun", "scripts/ensure-built.ts"] },
  { name: "sync-kits", command: ["bun", "scripts/sync-kits.ts"] },
];

const tasks: readonly Task[] = [
  { name: "check:packed", command: ["bun", "run", "check:packed"] },
  { name: "test:svelte", command: ["bun", "run", "--filter", "@hmziqrs/brand-svelte", "test"] },
  {
    name: "typecheck:kit",
    cwd: join(root, "packages/brand-astro"),
    steps: [
      ["bun", "check", "--no-script", "-p", "integration/tsconfig.json"],
      ["bun", "check", "--no-script", "--runExternalCode"],
    ],
  },
  {
    name: "typecheck:site",
    cwd: join(root, "apps/site"),
    command: ["bun", "check", "--no-script", "--runExternalCode"],
  },
  { name: "test:check", command: ["bun", "run", "--filter", "@hmziqrs/brand-check", "test"] },
  { name: "check:fmt", command: ["bun", "fmt", "--no-script", "--check"] },
  {
    name: "bun-lint",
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
  { name: "check:markup", command: ["bun", "run", "check:markup"] },
  // why: check:a11y builds apps/site, and typecheck:site reads the same src/paraglide files.
  { name: "check:a11y", command: ["bun", "run", "check:a11y"], deps: ["typecheck:site"] },
  { name: "check:i18n", command: ["bun", "run", "check:i18n"] },
  { name: "typecheck:ts", command: ["bun", "run", "typecheck:ts"] },
  {
    name: "typecheck:app",
    cwd: join(root, "boilerplates/astro-app"),
    command: ["bun", "check", "--no-script", "--runExternalCode"],
  },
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

function formatMs(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

async function runTask(task: Task, env?: Record<string, string | undefined>): Promise<TaskResult> {
  const started = performance.now();
  const steps = task.steps ?? (task.command ? [task.command] : []);
  let stdout = "";
  let stderr = "";
  let code = 0;
  for (const step of steps) {
    const proc = Bun.spawn([...step], { cwd: task.cwd ?? root, env, stdout: "pipe", stderr: "pipe" });
    const [out, err, exitCode] = await Promise.all([
      new Response(proc.stdout).text(),
      new Response(proc.stderr).text(),
      proc.exited,
    ]);
    stdout += out;
    stderr += err;
    code = exitCode;
    if (code !== 0) break;
  }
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

async function runSerial(queue: readonly Task[]): Promise<{ results: TaskResult[]; ok: boolean }> {
  const results: TaskResult[] = [];
  for (const task of queue) {
    const result = await runTask(task);
    results.push(result);
    reportTask(result);
    if (result.code !== 0) return { results, ok: false };
  }
  return { results, ok: true };
}

function isReady(task: Task, done: ReadonlySet<string>): boolean {
  return (task.deps ?? []).every((dep) => done.has(dep));
}

async function runDag(
  queue: readonly Task[],
  concurrency: number,
  env: Record<string, string | undefined>,
): Promise<TaskResult[]> {
  const pending = [...queue];
  const done = new Set<string>();
  const running = new Set<Promise<void>>();
  const results: TaskResult[] = [];

  const launch = (task: Task): void => {
    const job = runTask(task, env).then((result) => {
      results.push(result);
      reportTask(result);
      done.add(task.name);
      running.delete(job);
    });
    running.add(job);
  };

  while (pending.length > 0 || running.size > 0) {
    while (running.size < concurrency) {
      const index = pending.findIndex((task) => isReady(task, done));
      if (index === -1) break;
      const [task] = pending.splice(index, 1);
      if (task !== undefined) launch(task);
    }
    if (running.size === 0 && pending.length > 0) {
      throw new Error(`Unresolvable task dependencies: ${pending.map((task) => task.name).join(", ")}`);
    }
    await Promise.race(running);
  }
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

const childEnv: Record<string, string | undefined> = { ...process.env, BRAND_ALREADY_BUILT: "1" };
allResults.push(...(await runDag(tasks, CONCURRENCY, childEnv)));

const ok = printSummary(allResults, performance.now() - startedAll);
process.exit(ok ? 0 : 1);
