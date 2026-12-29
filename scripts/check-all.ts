import { existsSync } from "node:fs";
import { cpus } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const CONCURRENCY = process.env.CI === "true" ? Math.max(2, Math.min(4, cpus().length)) : 6;

type Task = {
  name: string;
  command?: readonly string[];
  steps?: readonly (readonly string[])[];
  cwd?: string;
  deps?: readonly string[];
  slots?: number;
};
type TaskResult = { name: string; code: number; ms: number; stdout: string; stderr: string };

function binCmd(pkgDir: string, bin: string, args: readonly string[]): readonly string[] {
  const local = join(root, pkgDir, "node_modules/.bin", bin);
  if (existsSync(local)) return [local, ...args];
  const rootBin = join(root, "node_modules/.bin", bin);
  if (existsSync(rootBin)) return [rootBin, ...args];
  return ["bun", "run", "--cwd", pkgDir, bin, ...args];
}

const tasks: readonly Task[] = [
  { name: "ensure-built", command: [process.execPath, "scripts/ensure-built.ts"], slots: 2 },
  { name: "sync-kits", command: [process.execPath, "scripts/sync-kits.ts"], deps: ["ensure-built"] },
  { name: "check:packed", command: [process.execPath, "scripts/check-packed.ts"], deps: ["ensure-built"], slots: 3 },
  {
    name: "test:svelte",
    command: ["bun", "run", "--filter", "@hmziqrs/brand-svelte", "test"],
    deps: ["sync-kits"],
    slots: 2,
  },
  {
    name: "typecheck:site",
    cwd: join(root, "apps/site"),
    command: ["bun", "check", "--no-script", "--runExternalCode"],
    deps: ["sync-kits"],
  },
  // why: check:a11y builds apps/site, and typecheck:site reads the same src/paraglide files.
  {
    name: "check:a11y",
    command: [process.execPath, "scripts/check-a11y.ts"],
    deps: ["typecheck:site"],
    slots: 2,
  },
  {
    name: "check:markup",
    command: [process.execPath, "--conditions=svelte", "scripts/check-markup.ts"],
    deps: ["ensure-built"],
    slots: 2,
  },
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
    deps: ["sync-kits"],
    slots: 2,
  },
  {
    name: "typecheck:kit",
    cwd: join(root, "packages/brand-astro"),
    steps: [
      ["bun", "check", "--no-script", "-p", "integration/tsconfig.json"],
      ["bun", "check", "--no-script", "--runExternalCode"],
    ],
    deps: ["sync-kits"],
  },
  {
    name: "test:check",
    command: ["bun", "run", "--filter", "@hmziqrs/brand-check", "test"],
    deps: ["ensure-built"],
    slots: 2,
  },
  {
    name: "check:kit:svelte",
    cwd: join(root, "packages/brand-svelte"),
    command: binCmd("packages/brand-svelte", "svelte-check", ["--tsconfig", "./tsconfig.json", "--fail-on-warnings"]),
    deps: ["sync-kits"],
  },
  {
    name: "check:kit:app",
    cwd: join(root, "boilerplates/svelte-app"),
    command: binCmd("boilerplates/svelte-app", "svelte-check", ["--tsconfig", "./tsconfig.json", "--fail-on-warnings"]),
    deps: ["sync-kits"],
  },
  { name: "test:astro", command: ["bun", "run", "--filter", "@hmziqrs/brand-astro", "test"], deps: ["sync-kits"] },
  { name: "test:core", command: ["bun", "run", "--filter", "@hmziqrs/brand-core", "test"], deps: ["ensure-built"] },
  {
    name: "typecheck:app",
    cwd: join(root, "boilerplates/astro-app"),
    command: ["bun", "check", "--no-script", "--runExternalCode"],
    deps: ["sync-kits"],
  },
  { name: "typecheck:ts", command: ["bun", "check", "--no-script", "-b"], deps: ["ensure-built"] },
  { name: "lint-brand", command: [process.execPath, "scripts/lint-brand.ts"], deps: ["ensure-built"] },
  { name: "check:fmt", command: ["bun", "fmt", "--no-script", "--check"] },
  {
    name: "check:i18n",
    command: [
      process.execPath,
      "packages/brand-check/bin/brand.ts",
      "i18n",
      "--project",
      "i18n/project.inlang",
      "--outdir",
      "i18n/paraglide",
      "--term",
      "search",
      "--term",
      "previous",
      "--strict",
    ],
    deps: ["ensure-built"],
  },
  { name: "test:roster", command: ["bun", "run", "--filter", "@hmziqrs/brand-roster", "test"], deps: ["ensure-built"] },
  {
    name: "test:check:dist",
    command: ["bun", "run", "--filter", "@hmziqrs/brand-check", "test:dist"],
    deps: ["ensure-built"],
  },
  { name: "test:site", command: ["bun", "run", "--filter", "brand-site", "test"], deps: ["ensure-built"] },
  { name: "check:contrast", command: [process.execPath, "scripts/check-contrast.ts"] },
  { name: "check:assets", command: [process.execPath, "scripts/check-assets.ts"] },
  { name: "check:parity", command: [process.execPath, "scripts/check-parity.ts"] },
  {
    name: "check:registries",
    command: [process.execPath, "scripts/generate-registries.ts", "--check"],
    deps: ["ensure-built"],
  },
  { name: "check:shader-posters", command: [process.execPath, "scripts/generate-shader-posters.ts", "--check"] },
  { name: "check:docs", command: [process.execPath, "scripts/docs/build.ts", "--check"], deps: ["ensure-built"] },
  { name: "check:families", command: [process.execPath, "scripts/check-families.ts"] },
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

function taskWeight(task: Task, budget: number): number {
  return Math.min(budget, Math.max(1, task.slots ?? 1));
}

function depsReady(task: Task, done: ReadonlySet<string>): boolean {
  return (task.deps ?? []).every((dep) => done.has(dep));
}

function depsFailed(task: Task, failed: ReadonlySet<string>): boolean {
  return (task.deps ?? []).some((dep) => failed.has(dep));
}

function pickNextTask(
  pending: Task[],
  state: { done: ReadonlySet<string>; failed: Set<string>; usedSlots: number; budget: number },
): { task: Task; weight: number } | "pruned" | null {
  for (let i = 0; i < pending.length; i++) {
    const task = pending[i];
    if (!task) continue;
    if (depsFailed(task, state.failed)) {
      pending.splice(i, 1);
      state.failed.add(task.name);
      return "pruned";
    }
    const weight = taskWeight(task, state.budget);
    if (depsReady(task, state.done) && (state.usedSlots + weight <= state.budget || state.usedSlots === 0)) {
      pending.splice(i, 1);
      return { task, weight };
    }
  }
  return null;
}

async function runDag(
  queue: readonly Task[],
  budget: number,
  envFor: (task: Task) => Record<string, string | undefined>,
): Promise<TaskResult[]> {
  const pending = [...queue];
  const done = new Set<string>();
  const failed = new Set<string>();
  const running = new Set<Promise<void>>();
  const results: TaskResult[] = [];
  let usedSlots = 0;

  const launch = (task: Task, weight: number): void => {
    usedSlots += weight;
    const job = runTask(task, envFor(task)).then((result) => {
      results.push(result);
      reportTask(result);
      if (result.code === 0) done.add(task.name);
      else failed.add(task.name);
      usedSlots -= weight;
      running.delete(job);
    });
    running.add(job);
  };

  while (pending.length > 0 || running.size > 0) {
    for (;;) {
      const picked = pickNextTask(pending, { done, failed, usedSlots, budget });
      if (picked === null) break;
      if (picked !== "pruned") launch(picked.task, picked.weight);
    }
    if (running.size === 0 && pending.length > 0) {
      throw new Error(`Unresolvable task dependencies: ${pending.map((task) => task.name).join(", ")}`);
    }
    if (running.size > 0) await Promise.race(running);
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
const baseEnv: Record<string, string | undefined> = { ...process.env };
const builtEnv: Record<string, string | undefined> = { ...process.env, BRAND_ALREADY_BUILT: "1" };

const allResults = await runDag(tasks, CONCURRENCY, (task) => (task.name === "ensure-built" ? baseEnv : builtEnv));
const ok = printSummary(allResults, performance.now() - startedAll);
process.exit(ok ? 0 : 1);
