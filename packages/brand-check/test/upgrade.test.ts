import { afterAll, beforeAll, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { runUpgrade, type UpgradeTools } from "../src/cli/upgrade.ts";

let root = "";
let counter = 0;
let printed: string[] = [];

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "brand-upgrade-"));
  const keep = (...parts: unknown[]) => {
    printed.push(parts.join(" "));
  };
  spyOn(console, "log").mockImplementation(keep);
  spyOn(console, "error").mockImplementation(keep);
});
beforeEach(() => {
  printed = [];
});
afterAll(() => {
  rmSync(root, { recursive: true, force: true });
});

const git = (cwd: string, ...args: string[]) =>
  Bun.spawnSync(["git", "-c", "user.name=t", "-c", "user.email=t@t.test", ...args], { cwd, stdout: "pipe" });

const manifest = `{
  "name": "site",
  "scripts": { "check-types": "astro check", "build": "astro build" },
  "dependencies": {
    "@hmziqrs/brand-astro": "0.3.3",
    "@hmziqrs/brand-core": "^0.3.3",
    "@hmziqrs/brand-textures": "workspace:*",
    "astro": "^7.0.0"
  }
}
`;
const checkRoot = "node_modules/@hmziqrs/brand-check";

function site(extra: Record<string, string> = {}): string {
  counter++;
  const dir = join(root, `site-${counter}`);
  const files = {
    "package.json": manifest,
    ".gitignore": "node_modules\n.astro\n",
    ".astro/types.d.ts": "",
    ".agents/skills/brand-ui/SKILL.md": "old",
    [`${checkRoot}/package.json`]:
      '{ "name": "@hmziqrs/brand-check", "version": "0.3.3", "bin": { "hmziq-brand": "bin.js" } }',
    [`${checkRoot}/dist/skills/brand-ui/SKILL.md`]: "new",
    [`${checkRoot}/dist/skills/brand-migrate/SKILL.md`]: "new",
    ...extra,
  };
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  git(dir, "init", "-q");
  git(dir, "add", ".");
  git(dir, "commit", "-q", "-m", "start");
  return dir;
}

const finding = (rule: string, level = "error") => ({ rule, level, file: "a.astro", message: "stop", snippet: rule });

function fakeTools(reports: object[][], failing: string[] = [], versions: Record<string, string> = {}) {
  const ran: string[] = [];
  const left = [...reports];
  const tools: UpgradeTools = {
    latest: (name) => Promise.resolve(versions[name] ?? "0.4.0"),
    run: (command, cwd) => {
      if (command[0] === "git") {
        const result = Bun.spawnSync([...command], { cwd, stdout: "pipe", stderr: "pipe" });
        return { code: result.exitCode ?? 1, stdout: result.stdout.toString() };
      }
      const line = command[0] === process.execPath ? `hmziq-brand ${command.slice(2).join(" ")}` : command.join(" ");
      ran.push(line);
      const stdout = line.startsWith("hmziq-brand check") ? JSON.stringify({ findings: left.shift() ?? [] }) : "";
      return { code: failing.includes(line) ? 1 : 0, stdout };
    },
  };
  return { tools, ran };
}

describe("upgrade", () => {
  test("refuses to start outside git or on a dirty tree, and changes nothing", async () => {
    const outside = join(root, "outside");
    mkdirSync(outside);
    writeFileSync(join(outside, "package.json"), manifest);
    const { tools, ran } = fakeTools([]);
    expect(await runUpgrade([], outside, tools)).toBe(2);
    expect(printed.join("\n")).toContain("needs a git repository");

    const dirty = site();
    writeFileSync(join(dirty, "note.txt"), "x");
    expect(await runUpgrade([], dirty, tools)).toBe(2);
    expect(printed.join("\n")).toContain("?? note.txt");
    expect(readFileSync(join(dirty, "package.json"), "utf8")).toBe(manifest);
    expect(ran).toEqual([]);
  });

  test("--dry-run prints the steps and changes nothing", async () => {
    const dir = site();
    const { tools, ran } = fakeTools([]);
    expect(await runUpgrade(["--dry-run"], dir, tools)).toBe(0);
    expect(printed.join("\n").split("\n")).toEqual([
      "1. hmziq-brand check, to record what already fails",
      "2. set @hmziqrs/brand-* to 0.4.0 in package.json",
      "3. bun install",
      "4. delete .astro",
      "5. refresh the brand skills in .agents/skills and .claude/skills",
      "6. bun run check-types",
      "7. bun run build",
      "8. hmziq-brand check and hmziq-brand doctor, from the new version",
    ]);
    expect(ran).toEqual([]);
    expect(existsSync(join(dir, ".astro"))).toBe(true);
    expect(git(dir, "status", "--porcelain").stdout.toString()).toBe("");
  });

  test("adds the tsrs patch a SvelteKit site needs before bun install", async () => {
    const svelte = manifest.replace(
      '"astro": "^7.0.0"',
      '"@sveltejs/kit": "^2.0.0",\n    "typescript": "npm:tsrs@7.1.0"',
    );
    const planned = site({ "package.json": svelte });
    expect(await runUpgrade(["--dry-run"], planned, fakeTools([]).tools)).toBe(0);
    expect(printed.join("\n")).toContain("add the tsrs patch to patches/ and patchedDependencies");
    expect(existsSync(join(planned, "patches"))).toBe(false);
    await runUpgrade([], planned, fakeTools([[], []]).tools);
    expect(existsSync(join(planned, "patches/tsrs@7.1.0.patch"))).toBe(true);
    expect(readFileSync(join(planned, "package.json"), "utf8")).toContain('"tsrs@7.1.0": "patches/tsrs@7.1.0.patch"');
  });

  test("--dry-run works on a dirty tree and leaves it as it is", async () => {
    const dir = site();
    writeFileSync(join(dir, "note.txt"), "x");
    const { tools, ran } = fakeTools([]);
    expect(await runUpgrade(["--dry-run"], dir, tools)).toBe(0);
    expect(printed[0]).toContain("set @hmziqrs/brand-* to 0.4.0 in package.json");
    expect(ran).toEqual([]);
    expect(git(dir, "status", "--porcelain").stdout.toString()).toBe("?? note.txt\n");
  });

  test("keeps ranges and workspace links, clears caches and refreshes only the skills that are there", async () => {
    const dir = site();
    const { tools, ran } = fakeTools([[], []]);
    expect(await runUpgrade([], dir, tools)).toBe(0);
    const next = readFileSync(join(dir, "package.json"), "utf8");
    expect(next).toBe(manifest.replaceAll("0.3.3", "0.4.0"));
    expect(existsSync(join(dir, ".astro"))).toBe(false);
    expect(readFileSync(join(dir, ".agents/skills/brand-ui/SKILL.md"), "utf8")).toBe("new");
    expect(existsSync(join(dir, ".agents/skills/brand-migrate"))).toBe(false);
    expect(existsSync(join(dir, ".claude"))).toBe(false);
    expect(ran).toEqual([
      "hmziq-brand check --json",
      "bun install",
      "bun run check-types",
      "bun run build",
      "hmziq-brand check --json",
      "hmziq-brand doctor",
    ]);
    expect(git(dir, "log", "--oneline").stdout.toString().trim().split("\n")).toHaveLength(1);
  });

  test("refreshes skills between a site in a subfolder and the top of the repository, and none above it", async () => {
    const above = join(root, ".agents/skills/brand-ui/SKILL.md");
    mkdirSync(dirname(above), { recursive: true });
    writeFileSync(above, "old");
    const dir = site({
      "apps/web/package.json": manifest,
      "apps/.claude/skills/brand-migrate/SKILL.md": "old",
    });
    const { tools } = fakeTools([[], []]);
    expect(await runUpgrade([], join(dir, "apps/web"), tools)).toBe(0);
    expect(readFileSync(join(dir, ".agents/skills/brand-ui/SKILL.md"), "utf8")).toBe("new");
    expect(readFileSync(join(dir, "apps/.claude/skills/brand-migrate/SKILL.md"), "utf8")).toBe("new");
    expect(readFileSync(above, "utf8")).toBe("old");
    expect(printed.filter((line) => line.startsWith("Refreshed"))).toEqual([
      "Refreshed ../.claude/skills/brand-migrate",
      "Refreshed ../../.agents/skills/brand-ui",
    ]);
    for (const missing of ["apps/web/.agents", "apps/web/.claude", "apps/.agents", ".claude"])
      expect(existsSync(join(dir, missing))).toBe(false);
  });

  test("runs SvelteKit's check script when no typecheck script is defined", async () => {
    const svelteManifest = manifest.replace('"check-types": "astro check"', '"check": "svelte-check"');
    const dir = site({ "package.json": svelteManifest });
    const { tools, ran } = fakeTools([[], []]);
    expect(await runUpgrade([], dir, tools)).toBe(0);
    expect(ran).toContain("bun run check");
  });

  test("refreshes nested skill reference files without removing user notes", async () => {
    const dir = site({
      ".agents/skills/brand-migrate/SKILL.md": "old-migrate",
      ".agents/skills/brand-migrate/notes.md": "mine",
      [`${checkRoot}/dist/skills/brand-migrate/references/subagents.md`]: "new-subagents",
    });
    const { tools } = fakeTools([[], []]);
    expect(await runUpgrade([], dir, tools)).toBe(0);
    expect(readFileSync(join(dir, ".agents/skills/brand-migrate/SKILL.md"), "utf8")).toBe("new");
    expect(readFileSync(join(dir, ".agents/skills/brand-migrate/references/subagents.md"), "utf8")).toBe(
      "new-subagents",
    );
    expect(readFileSync(join(dir, ".agents/skills/brand-migrate/notes.md"), "utf8")).toBe("mine");
  });

  test("leaves a skill alone when it links out of the repository", async () => {
    const outside = join(root, "shared-skills");
    mkdirSync(outside);
    writeFileSync(join(outside, "SKILL.md"), "old");
    const dir = site({ ".claude/skills/brand-migrate/notes.md": "mine" });
    symlinkSync(outside, join(dir, ".claude/skills/brand-ui"));
    symlinkSync(join(outside, "SKILL.md"), join(dir, ".claude/skills/brand-migrate/SKILL.md"));
    git(dir, "add", ".");
    git(dir, "commit", "-q", "-m", "link the skills");
    const { tools } = fakeTools([[], []]);
    expect(await runUpgrade([], dir, tools)).toBe(0);
    expect(readFileSync(join(outside, "SKILL.md"), "utf8")).toBe("old");
    expect(printed.filter((line) => line.startsWith("Skipped")).toSorted()).toEqual([
      "Skipped .claude/skills/brand-migrate: it links to a place outside the git repository.",
      "Skipped .claude/skills/brand-ui: it links to a place outside the git repository.",
    ]);
  });

  test("lists only what the new version rejects, and fails", async () => {
    const { tools } = fakeTools([[finding("colors")], [finding("colors"), finding("split-heading")]]);
    expect(await runUpgrade([], site(), tools)).toBe(1);
    const text = printed.join("\n");
    expect(text).toContain("1 findings the old one did not (1 errors)");
    expect(text).toContain("split-heading (1): stop");
    expect(text).not.toContain("colors (1)");
    expect(text).toContain("these fail: check.");
  });

  test("runs the later steps when one fails, and names it", async () => {
    const { tools, ran } = fakeTools([[], []], ["bun run build"]);
    expect(await runUpgrade([], site(), tools)).toBe(1);
    expect(ran.at(-1)).toBe("hmziq-brand doctor");
    expect(printed.join("\n")).toContain("these fail: build.");
  });

  test("stops after a failed install and says how to undo it", async () => {
    const { tools, ran } = fakeTools([[]], ["bun install"]);
    expect(await runUpgrade([], site(), tools)).toBe(1);
    expect(ran.at(-1)).toBe("bun install");
    expect(printed.join("\n")).toContain("git restore .");
  });

  test("does not start when the latest versions differ", async () => {
    const { tools } = fakeTools([], [], { "@hmziqrs/brand-core": "0.3.9" });
    const dir = site();
    expect(await runUpgrade([], dir, tools)).toBe(2);
    expect(printed.join("\n")).toContain("half published");
    expect(readFileSync(join(dir, "package.json"), "utf8")).toBe(manifest);
  });

  test("keeps a cache folder that git tracks", async () => {
    const dir = site({ "project.inlang/cache/plugin.js": "x" });
    const { tools } = fakeTools([[], []]);
    await runUpgrade([], dir, tools);
    expect(existsSync(join(dir, "project.inlang/cache/plugin.js"))).toBe(true);
  });

  describe("when every pin is already on the latest version", () => {
    const latest = { "@hmziqrs/brand-astro": "0.3.3", "@hmziqrs/brand-core": "0.3.3" };

    test("says so and only refreshes the skills", async () => {
      const dir = site();
      const { tools, ran } = fakeTools([], [], latest);
      expect(await runUpgrade([], dir, tools)).toBe(0);
      expect(printed).toEqual([
        "Every @hmziqrs/brand-* package is already on 0.3.3.",
        "Refreshed .agents/skills/brand-ui",
      ]);
      expect(readFileSync(join(dir, ".agents/skills/brand-ui/SKILL.md"), "utf8")).toBe("new");
      expect(ran).toEqual([]);
    });

    test("--dry-run names that step and leaves the skills alone", async () => {
      const dir = site();
      const { tools } = fakeTools([], [], latest);
      expect(await runUpgrade(["--dry-run"], dir, tools)).toBe(0);
      expect(printed.at(-1)).toBe("1. refresh the brand skills in .agents/skills and .claude/skills");
      expect(readFileSync(join(dir, ".agents/skills/brand-ui/SKILL.md"), "utf8")).toBe("old");
    });

    test("installs first when node_modules still holds another version", async () => {
      const older = '{ "name": "@hmziqrs/brand-check", "version": "0.3.2", "bin": { "hmziq-brand": "bin.js" } }';
      const dir = site({ [`${checkRoot}/package.json`]: older });
      const { tools, ran } = fakeTools([[], []], [], latest);
      expect(await runUpgrade([], dir, tools)).toBe(0);
      expect(ran).toContain("bun install");
      expect(printed.join("\n")).not.toContain("already on");
    });
  });
});
