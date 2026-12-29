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

async function runSuite(
  name: string,
  command: readonly string[],
  env: Record<string, string | undefined>,
): Promise<number> {
  const started = performance.now();
  const proc = Bun.spawn([...command], { cwd: root, env, stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  const ms = `${((performance.now() - started) / 1000).toFixed(1)}s`;
  if (code === 0) {
    console.log(`PASS ${name} (${ms})`);
  } else {
    console.error(`FAIL ${name} (exit ${code}, ${ms})`);
    if (stdout) process.stderr.write(stdout);
    if (stderr) process.stderr.write(stderr);
  }
  return code;
}

const files = changedPaths(baseRef);
if (files.length === 0) {
  console.log("test:changed: no changed files");
  process.exit(0);
}

const touchedCore = files.some((file) => file.startsWith("packages/brand-core/"));
const touchedTextures = files.some((file) => file.startsWith("packages/brand-textures/"));
const touchedRoster = files.some((file) => file.startsWith("packages/brand-roster/"));
const touchedCheck = files.some((file) => file.startsWith("packages/brand-check/") || file.startsWith("skills/"));
const touchedSvelte = files.some((file) => file.startsWith("packages/brand-svelte/"));
const touchedAstro = files.some((file) => file.startsWith("packages/brand-astro/"));
const touchedSite = files.some((file) => file.startsWith("apps/site/"));

const needsBuild = touchedCore || touchedRoster || touchedCheck || touchedSvelte || touchedAstro;
const suites: { name: string; command: readonly string[] }[] = [];
if (touchedCore || touchedTextures) {
  suites.push({ name: "test:core", command: ["bun", "run", "--filter", "@hmziqrs/brand-core", "test"] });
}
if (touchedRoster) {
  suites.push({ name: "test:roster", command: ["bun", "run", "--filter", "@hmziqrs/brand-roster", "test"] });
}
if (touchedCheck || touchedRoster || touchedCore) {
  suites.push({ name: "test:check", command: ["bun", "run", "--filter", "@hmziqrs/brand-check", "test"] });
  suites.push({ name: "test:check:dist", command: ["bun", "run", "--filter", "@hmziqrs/brand-check", "test:dist"] });
}
if (touchedSvelte || touchedCore || touchedTextures) {
  suites.push({ name: "test:svelte", command: ["bun", "run", "--filter", "@hmziqrs/brand-svelte", "test"] });
}
if (touchedAstro || touchedCore || touchedTextures) {
  suites.push({ name: "test:astro", command: ["bun", "run", "--filter", "@hmziqrs/brand-astro", "test"] });
}
if (touchedSite || touchedAstro || touchedRoster || touchedCore || touchedTextures) {
  suites.push({ name: "test:site", command: ["bun", "run", "--filter", "brand-site", "test"] });
}

if (suites.length === 0) {
  console.log(`test:changed: no package test targets for ${files.length} changed file(s)`);
  process.exit(0);
}

if (needsBuild) {
  const buildCode = await runSuite("ensure-built", ["bun", "scripts/ensure-built.ts"], process.env);
  if (buildCode !== 0) process.exit(buildCode);
}

const env = { ...process.env, BRAND_ALREADY_BUILT: "1" };
const codes = await Promise.all(suites.map((suite) => runSuite(suite.name, suite.command, env)));
const failed = codes.find((code) => code !== 0);
process.exit(failed ?? 0);
