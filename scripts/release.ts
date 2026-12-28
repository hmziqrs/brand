import { copyFileSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { hasRelease } from "../packages/brand-core/src/changelog.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const order = ["brand-core", "brand-textures", "brand-check", "brand-astro", "brand-svelte"] as const;
const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const skipCheck = args.includes("--skip-check");
const publishArgs = args.filter((arg) => arg !== "--dry-run" && arg !== "--skip-check");

type Manifest = { name: string; version: string; private?: boolean };

function run(command: string, argv: string[], cwd = root, quiet = false): { status: number; out: string } {
  if (quiet) {
    const result = Bun.spawnSync([command, ...argv], { cwd, stdin: "ignore", stdout: "pipe", stderr: "pipe" });
    return { status: result.exitCode ?? 1, out: `${result.stdout.toString()}${result.stderr.toString()}` };
  }
  const result = Bun.spawnSync([command, ...argv], { cwd, stdin: "inherit", stdout: "inherit", stderr: "inherit" });
  return { status: result.exitCode ?? 1, out: "" };
}

function must(command: string, argv: string[], cwd = root): void {
  if (run(command, argv, cwd).status !== 0) {
    console.error(`${command} ${argv.join(" ")} failed in ${cwd}`);
    process.exit(1);
  }
}

async function published(name: string, version: string): Promise<boolean> {
  const response = await fetch(`https://registry.npmjs.org/${name.replace("/", "%2f")}/${version}`);
  if (response.status === 200) return true;
  if (response.status === 404) return false;
  throw new Error(`Unexpected HTTP ${response.status} from registry.npmjs.org for ${name}@${version}`);
}

const manifests = order.map((dir) => ({
  dir: join(root, "packages", dir),
  pkg: JSON.parse(readFileSync(join(root, "packages", dir, "package.json"), "utf8")) as Manifest,
}));

for (const { pkg } of manifests) {
  if (pkg.private) {
    console.error(`${pkg.name} is private; remove "private" before releasing it.`);
    process.exit(1);
  }
}

const changelog = readFileSync(join(root, "CHANGELOG.md"), "utf8");
const missing = manifests.filter(({ pkg }) => !hasRelease(changelog, pkg.version));
if (missing.length) {
  const versions = [...new Set(missing.map(({ pkg }) => pkg.version))]
    .map((v) => `"## [${v}] - YYYY-MM-DD"`)
    .join(", ");
  console.error(`CHANGELOG.md has no ${versions} release. Write it before releasing.`);
  process.exit(1);
}

if (run("git", ["status", "--porcelain"], root, true).out.trim()) {
  console.error("The working tree has changes. Commit them first, so the tags point at what was published.");
  process.exit(1);
}

const oidc = process.env.GITHUB_ACTIONS === "true";
const who = oidc ? { status: 0, out: "" } : run("bun", ["pm", "whoami"], root, true);
if (who.status !== 0 && !dryRun) {
  console.error("Not logged in to npm. Run: bunx npm login");
  process.exit(1);
}
if (who.status === 0 && who.out) console.log(`npm user: ${who.out.trim()}`);

if (!skipCheck) must("bun", ["run", "check"]);

function publishPackage(dir: string): void {
  const copied = [
    "CHANGELOG.md",
    ...(dir.endsWith("brand-astro") || dir.endsWith("brand-svelte") ? ["THIRD_PARTY_NOTICES.md"] : []),
  ];
  for (const name of copied) copyFileSync(join(root, name), join(dir, name));
  try {
    if (dryRun) {
      must("bun", ["pm", "pack", "--dry-run"], dir);
      return;
    }
    if (!oidc) {
      must("bun", ["publish", "--access", "public", ...publishArgs], dir);
      return;
    }
    const packDir = mkdtempSync(join(tmpdir(), "brand-pack-"));
    try {
      must("bun", ["pm", "pack", "--destination", packDir], dir);
      const tgz = readdirSync(packDir).find((f) => f.endsWith(".tgz"));
      if (!tgz) throw new Error(`No .tgz produced in ${packDir}`);
      must("npm", ["publish", join(packDir, tgz), "--access", "public", ...publishArgs], dir);
    } finally {
      rmSync(packDir, { recursive: true, force: true });
    }
  } finally {
    for (const name of copied) rmSync(join(dir, name), { force: true });
  }
}

const tags = new Set(run("git", ["tag", "--list"], root, true).out.split("\n").filter(Boolean));
const made: string[] = [];

for (const { dir, pkg } of manifests) {
  const tag = `${pkg.name}@${pkg.version}`;
  if (await published(pkg.name, pkg.version)) {
    console.log(`${tag} is already on npm, skipped.`);
  } else {
    console.log(`Publishing ${tag}${dryRun ? " (dry run)" : ""}`);
    publishPackage(dir);
  }
  if (!dryRun && !tags.has(tag)) {
    must("git", ["tag", "-a", tag, "-m", tag]);
    made.push(tag);
  }
}

if (dryRun) console.log("Dry run finished: nothing was published or tagged.");
else if (made.length) console.log(`Tagged ${made.join(", ")}. Push with: git push --follow-tags`);
else console.log("Nothing new to tag.");
