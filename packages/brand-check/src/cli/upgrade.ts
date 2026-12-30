import { spawnSync } from "node:child_process";
import { cpSync, existsSync, lstatSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, sep } from "node:path";
import { parseArgs } from "node:util";
import { usageError, type Command } from "./command.ts";
import { latestVersion } from "./latest.ts";
import { packageVersion, resolvePackageBin } from "./tools.ts";
import { addTsrsPatch, needsTsrsPatch } from "./tsrs-patch.ts";

export const upgradeUsage = `Usage: hmziq-brand upgrade [options]

Moves every @hmziqrs/brand-* package in the repository to the latest version, all to the same one.
Run it from the site's folder, on a clean git tree (--dry-run accepts any tree). It uses Bun. In order, it:
  1. runs check, to know what the site already fails
  2. writes the new version into package.json, adds the tsrs patch a SvelteKit site needs under Bun
     (patches/ and patchedDependencies) and runs bun install
  3. deletes the Astro, Vite, SvelteKit and Paraglide caches
  4. refreshes the brand skills in .agents/skills and .claude/skills that are already there,
     in the site's folder and the folders above it, up to the top of the git repository
  5. runs the site's type check and build scripts, then check and doctor from the new version
  6. lists what the new version rejects and the old one did not
When every package is already on the latest version, it only refreshes the skills.

It never commits or pushes. To undo it, run git restore . and bun install, and delete patches/ if it is new.

Options:
  --dry-run   print the steps and change nothing
  -h, --help  show this

Exit 0 when every step passes, 1 when a step or the new check fails, 2 when it does not start.`;

export type Ran = { code: number; stdout: string };
export type UpgradeTools = {
  run: (command: readonly string[], cwd: string, output: "capture" | "show") => Ran;
  latest: (name: string) => Promise<string>;
};
type Manifest = { file: string; text: string; names: string[]; next: string };
type Finding = { rule: string; file: string; line?: number; level: string; message: string; snippet: string };
type Script = { name: string; label: string };
type Plan = { version: string; root: string; changed: Manifest[]; caches: string[]; scripts: Script[] };

const brandVersion = /(?<="(@hmziqrs\/brand-[a-z-]+)"\s*:\s*"[~^]?)\d[^"]*(?=")/g;
const cacheDirs = [".astro", "node_modules/.astro", "node_modules/.vite", ".svelte-kit", "project.inlang/cache"];
const skillTargets = [".agents/skills", ".claude/skills"];
const skillStep = `refresh the brand skills in ${skillTargets.join(" and ")}`;
const patchStep = "add the tsrs patch to patches/ and patchedDependencies";
const bundledSkills = "node_modules/@hmziqrs/brand-check/dist/skills";
const typeScripts = ["typecheck", "check-types", "check:types", "types", "check"];

const systemTools: UpgradeTools = {
  run: ([command = "", ...args], cwd, output) => {
    const result = spawnSync(command, args, {
      cwd,
      encoding: "utf8",
      maxBuffer: 256 * 1024 * 1024,
      stdio: output === "show" ? "inherit" : ["ignore", "pipe", "pipe"],
    });
    return { code: result.status ?? 2, stdout: output === "show" ? "" : result.stdout };
  },
  latest: latestVersion,
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

function repoRoot(cwd: string, { run }: UpgradeTools): string {
  const top = run(["git", "rev-parse", "--show-toplevel"], cwd, "capture");
  if (top.code !== 0) throw new Error("upgrade needs a git repository, so its changes can be reviewed and undone.");
  return top.stdout.trim();
}

function requireClean(root: string, { run }: UpgradeTools): void {
  const dirty = run(["git", "status", "--porcelain"], root, "capture").stdout.trimEnd();
  if (dirty !== "") throw new Error(`The git tree has changes. Commit or stash them first:\n${dirty}`);
}

function manifestsIn(root: string, { run }: UpgradeTools): Manifest[] {
  const listed = run(["git", "ls-files", "-z", "--", "package.json", "**/package.json"], root, "capture").stdout;
  return listed
    .split("\0")
    .filter((path) => path !== "" && existsSync(join(root, path)))
    .map((path) => {
      const file = join(root, path);
      const text = readFileSync(file, "utf8");
      return { file, text, names: [...text.matchAll(brandVersion)].map((match) => match[1] ?? ""), next: text };
    })
    .filter((manifest) => manifest.names.length > 0);
}

async function sharedVersion(names: readonly string[], { latest }: UpgradeTools): Promise<string> {
  const versions = await Promise.all(names.map(async (name) => [name, await latest(name)] as const));
  const [first] = versions;
  if (first === undefined) throw new Error("No package.json pins an @hmziqrs/brand-* version. Nothing to upgrade.");
  if (versions.some(([, version]) => version !== first[1]))
    throw new Error(
      `The latest versions differ, so a release may be half published. Try again later:\n${versions
        .map(([name, version]) => `  ${name} ${version}`)
        .join("\n")}`,
    );
  return first[1];
}

function scriptsOf(cwd: string): Script[] {
  const file = join(cwd, "package.json");
  if (!existsSync(file)) throw new Error("Run upgrade from the folder that holds the site's package.json.");
  const manifest: unknown = JSON.parse(readFileSync(file, "utf8"));
  const scripts = isRecord(manifest) && isRecord(manifest.scripts) ? manifest.scripts : {};
  const types = typeScripts.find((name) => name in scripts);
  return [
    ...(types === undefined ? [] : [{ name: types, label: "types" }]),
    ...("build" in scripts ? [{ name: "build", label: "build" }] : []),
  ];
}

async function planFor(root: string, cwd: string, tools: UpgradeTools): Promise<Plan> {
  const scripts = scriptsOf(cwd);
  const manifests = manifestsIn(root, tools);
  const version = await sharedVersion([...new Set(manifests.flatMap(({ names }) => names))], tools);
  const changed = manifests
    .map((manifest) => ({
      ...manifest,
      next: manifest.text.replace(brandVersion, version),
    }))
    .filter(({ text, next }) => text !== next);
  const folders = [...new Set([cwd, ...manifests.map(({ file }) => dirname(file))])];
  const caches = folders
    .flatMap((folder) => cacheDirs.map((dir) => join(folder, dir)))
    .filter((dir) => existsSync(dir) && tools.run(["git", "ls-files", "--", dir], root, "capture").stdout === "");
  return { version, root, changed, caches, scripts };
}

function printPlan(plan: Plan, cwd: string): void {
  const show = (path: string): string => relative(cwd, path) || ".";
  const steps = [
    "hmziq-brand check, to record what already fails",
    ...plan.changed.map(({ file }) => `set @hmziqrs/brand-* to ${plan.version} in ${show(file)}`),
    ...(needsTsrsPatch(cwd) ? [patchStep] : []),
    "bun install",
    ...plan.caches.map((dir) => `delete ${show(dir)}`),
    skillStep,
    ...plan.scripts.map(({ name }) => `bun run ${name}`),
    "hmziq-brand check and hmziq-brand doctor, from the new version",
  ];
  console.log(steps.map((step, index) => `${index + 1}. ${step}`).join("\n"));
}

const isFinding = (value: unknown): value is Finding =>
  isRecord(value) && ["rule", "file", "level", "message", "snippet"].every((key) => typeof value[key] === "string");

function brandCommand(cwd: string, args: readonly string[]): string[] | undefined {
  const bin = resolvePackageBin("@hmziqrs/brand-check", "hmziq-brand", cwd);
  return bin === null ? undefined : [process.execPath, bin, ...args];
}

function findingsNow(cwd: string, { run }: UpgradeTools): Finding[] | undefined {
  const command = brandCommand(cwd, ["check", "--json"]);
  if (command === undefined) return undefined;
  try {
    const report: unknown = JSON.parse(run(command, cwd, "capture").stdout);
    return isRecord(report) && Array.isArray(report.findings) ? report.findings.filter(isFinding) : undefined;
  } catch {
    return undefined;
  }
}

function isInside(root: string, path: string): boolean {
  const way = relative(root, path);
  return way !== ".." && !way.startsWith(`..${sep}`) && !isAbsolute(way);
}

function foldersUpTo(root: string, folder: string): string[] {
  if (!isInside(root, folder)) return [];
  return folder === root ? [folder] : [folder, ...foldersUpTo(root, dirname(folder))];
}

function landsInside(root: string, path: string): boolean {
  if (lstatSync(path, { throwIfNoEntry: false }) === undefined) return true;
  try {
    return isInside(root, realpathSync(path));
  } catch {
    return false;
  }
}

function refreshSkills(root: string, cwd: string): void {
  const folders = foldersUpTo(root, cwd);
  const bundled = folders.map((folder) => join(folder, bundledSkills)).find((dir) => existsSync(dir));
  if (bundled === undefined) return;
  const names = readdirSync(bundled).filter((name) => existsSync(join(bundled, name, "SKILL.md")));
  for (const folder of folders.flatMap((dir) => skillTargets.map((target) => join(dir, target)))) {
    for (const name of names.filter((entry) => existsSync(join(folder, entry)))) {
      const from = join(bundled, name);
      const to = join(folder, name);
      const shown = relative(cwd, to);
      const written = ["", ...readdirSync(from, { recursive: true, encoding: "utf8" })].map((path) => join(to, path));
      if (written.every((path) => landsInside(root, path))) {
        cpSync(from, realpathSync(to), { recursive: true, force: true });
        console.log(`Refreshed ${shown}`);
      } else console.log(`Skipped ${shown}: it links to a place outside the git repository.`);
    }
  }
}

const keyOf = ({ rule, file, snippet }: Finding): string => [rule, file, snippet].join("\0");
const SHOWN_PER_RULE = 5;

function printNew(before: readonly Finding[], after: readonly Finding[]): void {
  const known = new Set(before.map(keyOf));
  const fresh = after.filter((finding) => !known.has(keyOf(finding)));
  const errors = fresh.filter(({ level }) => level === "error").length;
  if (fresh.length === 0) {
    console.log("The new version rejects nothing that the old one accepted.");
    return;
  }
  console.log(`The new version reports ${fresh.length} findings the old one did not (${errors} errors):`);
  for (const rule of new Set(fresh.map((finding) => finding.rule))) {
    const list = fresh.filter((finding) => finding.rule === rule);
    console.log(`\n${rule} (${list.length}): ${list[0]?.message ?? ""}`);
    for (const { file, line, snippet } of list.slice(0, SHOWN_PER_RULE))
      console.log(`  ${file}${line === undefined ? "" : `:${line}`}  ${snippet}`);
    if (list.length > SHOWN_PER_RULE) console.log(`  and ${list.length - SHOWN_PER_RULE} more`);
  }
}

function verify(plan: Plan, cwd: string, before: readonly Finding[], tools: UpgradeTools): number {
  const failed: string[] = [];
  for (const { name, label } of plan.scripts) {
    console.log(`\nbun run ${name}`);
    if (tools.run(["bun", "run", name], cwd, "show").code !== 0) failed.push(label);
  }
  const after = findingsNow(cwd, tools);
  console.log("");
  if (after === undefined) failed.push("check");
  else {
    printNew(before, after);
    if (after.some(({ level }) => level === "error")) failed.push("check");
  }
  console.log("\nhmziq-brand doctor");
  const doctor = brandCommand(cwd, ["doctor"]);
  if (doctor === undefined || tools.run(doctor, cwd, "show").code !== 0) failed.push("doctor");
  console.log(
    failed.length === 0
      ? `\nEvery step passes on ${plan.version}. Nothing is committed.`
      : `\nOn ${plan.version}, these fail: ${failed.join(", ")}. Read the changelog's Migrate notes. Nothing is committed.`,
  );
  return failed.length === 0 ? 0 : 1;
}

function apply(plan: Plan, cwd: string, tools: UpgradeTools): number {
  const before = findingsNow(cwd, tools);
  if (before === undefined) console.log("The old check could not run, so every finding is listed as new.");
  for (const { file, next } of plan.changed) writeFileSync(file, next);
  addTsrsPatch(cwd);
  if (tools.run(["bun", "install"], cwd, "show").code !== 0) {
    console.error("bun install failed. Undo the version change with: git restore .");
    return 1;
  }
  for (const dir of plan.caches) rmSync(dir, { recursive: true, force: true });
  refreshSkills(plan.root, cwd);
  return verify(plan, cwd, before ?? [], tools);
}

export async function runUpgrade(argv: string[], cwd: string, tools: UpgradeTools = systemTools): Promise<number> {
  let dryRun: boolean;
  try {
    const { values } = parseArgs({
      args: argv,
      allowPositionals: false,
      options: {
        "dry-run": { type: "boolean", default: false },
        help: { type: "boolean", short: "h", default: false },
      },
    });
    if (values.help) {
      console.log(upgradeUsage);
      return 0;
    }
    dryRun = values["dry-run"];
  } catch (error) {
    return usageError(error, upgradeUsage);
  }
  try {
    const site = realpathSync(cwd);
    const root = repoRoot(site, tools);
    if (!dryRun) requireClean(root, tools);
    const plan = await planFor(root, site, tools);
    if (plan.changed.length === 0 && packageVersion("@hmziqrs/brand-check", site) === plan.version) {
      console.log(`Every @hmziqrs/brand-* package is already on ${plan.version}.`);
      if (dryRun) console.log(`1. ${skillStep}`);
      else refreshSkills(root, site);
      if (needsTsrsPatch(site)) console.log("The tsrs patch is missing. Run hmziq-brand init, then bun install.");
      return 0;
    }
    printPlan(plan, site);
    return dryRun ? 0 : apply(plan, site, tools);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }
}

export const upgrade: Command = {
  name: "upgrade",
  summary: "move the brand packages to the latest version and list what it rejects",
  usage: upgradeUsage,
  run: (argv, cwd) => runUpgrade(argv, cwd),
};
