import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));

type Task = { name: string; command: readonly string[] };
type TaskResult = { name: string; code: number; ms: number; stdout: string; stderr: string };

const tasks: readonly Task[] = [
  { name: "test:core", command: ["bun", "run", "--filter", "@hmziqrs/brand-core", "test"] },
  { name: "test:roster", command: ["bun", "run", "--filter", "@hmziqrs/brand-roster", "test"] },
  { name: "test:check", command: ["bun", "run", "--filter", "@hmziqrs/brand-check", "test"] },
  { name: "test:check:dist", command: ["bun", "run", "--filter", "@hmziqrs/brand-check", "test:dist"] },
  { name: "test:svelte", command: ["bun", "run", "--filter", "@hmziqrs/brand-svelte", "test"] },
  { name: "test:astro", command: ["bun", "run", "--filter", "@hmziqrs/brand-astro", "test"] },
  { name: "test:site", command: ["bun", "run", "--filter", "brand-site", "test"] },
];

function formatMs(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

async function runTask(task: Task, env?: Record<string, string | undefined>): Promise<TaskResult> {
  const started = performance.now();
  const proc = Bun.spawn([...task.command], { cwd: root, env: env ?? process.env, stdout: "pipe", stderr: "pipe" });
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
const built = await runTask({ name: "ensure-built", command: ["bun", "scripts/ensure-built.ts"] });
reportTask(built);
if (built.code !== 0) process.exit(built.code);

const childEnv = { ...process.env, BRAND_ALREADY_BUILT: "1" };
const results = await Promise.all(
  tasks.map(async (task) => {
    const result = await runTask(task, childEnv);
    reportTask(result);
    return result;
  }),
);

const ok = printSummary(results, performance.now() - startedAll);
process.exit(ok ? 0 : 1);
