import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));

const commands: readonly (readonly string[])[] = [
  ["bun", "run", "--cwd", "packages/brand-astro", "astro", "sync"],
  ["bun", "run", "--cwd", "apps/site", "astro", "sync"],
  ["bun", "run", "--cwd", "boilerplates/astro-app", "astro", "sync"],
  ["bun", "run", "--cwd", "packages/brand-svelte", "svelte-kit", "sync"],
  ["bun", "run", "--cwd", "boilerplates/svelte-app", "svelte-kit", "sync"],
];

type SyncResult = { command: readonly string[]; code: number; stdout: string; stderr: string };

async function runSync(command: readonly string[]): Promise<SyncResult> {
  const proc = Bun.spawn([...command], { cwd: root, stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return { command, code, stdout, stderr };
}

const results = await Promise.all(commands.map(runSync));
const failed = results.filter((result) => result.code !== 0);
for (const result of failed) {
  console.error(`Failed (exit ${result.code}): ${result.command.join(" ")}`);
  if (result.stdout) process.stderr.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
}
process.exit(failed.length === 0 ? 0 : 1);
