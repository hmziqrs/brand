import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import base from "../oxlint.js";
import typeAware from "../oxlint/type-aware.js";
import { runInit } from "../src/cli/init.ts";
import { mergeFmtConfig } from "../src/cli/fmt.ts";
import { extendsPreset, prepareLint, typescriptConfigError } from "../src/cli/lint.ts";
import server, { serverOverride } from "../oxlint/server.js";
import { parseJsonc } from "../src/cli/tools.ts";
import { withPatchEntry } from "../src/cli/tsrs-patch.ts";

const packageRoot = fileURLToPath(new URL("..", import.meta.url));
const repository = fileURLToPath(new URL("../../..", import.meta.url));
const bin = join(packageRoot, "bin/brand.ts");

const read = (dir: string, path: string): string => readFileSync(join(dir, path), "utf8");
const write = (dir: string, path: string, text: string): void => {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), text);
};

function run(dir: string, args: string[]) {
  const result = Bun.spawnSync([process.execPath, bin, ...args], { cwd: dir, stdout: "pipe", stderr: "pipe" });
  return { status: result.exitCode, output: `${result.stdout.toString()}${result.stderr.toString()}` };
}

let root = "";

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "brand-cli-"));
});

afterAll(() => {
  rmSync(root, { recursive: true, force: true });
});

let counter = 0;
function fixture(links: readonly string[] = []): string {
  counter++;
  const dir = join(root, `case-${counter}`);
  const modules = join(dir, "node_modules");
  mkdirSync(join(modules, "@hmziqrs"), { recursive: true });
  for (const name of links) {
    const target = name === "brand-check" ? packageRoot : join(repository, "node_modules", name);
    const link = name === "brand-check" ? join(modules, "@hmziqrs", name) : join(modules, name);
    if (existsSync(target)) {
      symlinkSync(target, link, "dir");
    } else if (name === "oxlint-tsgolint") {
      mkdirSync(link, { recursive: true });
      writeFileSync(join(link, "package.json"), '{"name":"oxlint-tsgolint","version":"7.0.0"}\n');
    }
  }
  write(dir, "package.json", '{"name":"fixture","private":true,"type":"module"}\n');
  return dir;
}

describe("presets", () => {
  test("the base config keeps consumer-safe overrides", () => {
    expect(base.plugins).toEqual(["typescript", "oxc", "import", "unicorn", "promise"]);
    for (const override of base.overrides ?? []) {
      for (const pattern of override.files) expect(pattern.startsWith("**/")).toBe(true);
    }
    const text = JSON.stringify(base);
    expect(text).not.toContain("packages/brand-check");
    expect(text).not.toContain("brand-core");
  });

  test("type-aware rules live only in the type-aware preset", () => {
    const baseRules = Object.keys((base as { rules?: Record<string, unknown> }).rules ?? {});
    const aware = Object.keys((typeAware as { rules?: Record<string, unknown> }).rules ?? {});
    for (const rule of [
      "typescript/no-floating-promises",
      "typescript/await-thenable",
      "typescript/switch-exhaustiveness-check",
    ]) {
      expect(baseRules).not.toContain(rule);
      expect(aware).toContain(rule);
    }
    expect(aware).toContain("typescript/consistent-return");
  });

  test("the server preset turns no-console off in src", () => {
    expect(server.overrides).toEqual([{ files: ["**/src/**"], rules: { "no-console": "off" } }]);
    expect(serverOverride(["apps/api/src/**"])).toEqual({ files: ["apps/api/src/**"], rules: { "no-console": "off" } });
  });

  test("the strict tsconfig carries only strictness flags", () => {
    const strict = JSON.parse(read(packageRoot, "tsconfig.strict.json")) as {
      compilerOptions: Record<string, unknown>;
    };
    expect(Object.keys(strict.compilerOptions).sort()).toEqual([
      "noFallthroughCasesInSwitch",
      "noImplicitReturns",
      "noUncheckedIndexedAccess",
      "noUnusedLocals",
      "noUnusedParameters",
      "strict",
      "verbatimModuleSyntax",
    ]);
    expect(Object.values(strict.compilerOptions).every((value) => value === true)).toBe(true);
  });

  test("the formatter config matches the repo style", () => {
    const oxfmt = JSON.parse(read(packageRoot, "oxfmt.json")) as Record<string, unknown>;
    expect(oxfmt.singleQuote).toBe(false);
    expect(oxfmt.semi).toBe(true);
    expect(oxfmt.printWidth).toBe(120);
    expect(oxfmt.trailingComma).toBe("all");
    expect(oxfmt.ignorePatterns).toEqual([
      "**/dist/**",
      "**/dist.next/**",
      "**/dist.old/**",
      "**/.astro/**",
      "**/.svelte-kit/**",
      "**/.expo/**",
      "**/.turbo/**",
      "**/.wrangler/**",
    ]);
  });
});

describe("init", () => {
  const consumerRules: readonly [string, string, string] = [
    'Before building UI run `bunx hmziq-brand find "<need>" --compact`; compose the primitive and driver it names. Run `bunx hmziq-brand families --compact` before adding any component.',
    "Never add a component that only presets another component's prop: use the family recipe `bunx hmziq-brand show <Name> --section recipes` lists instead.",
    "Every new shared component needs a family or a job and a docs entry; run `bunx hmziq-brand find` first so it does not copy a kit piece.",
  ];

  test("scaffolds the UI configs", () => {
    const dir = fixture();
    write(dir, "src/styles/global.css", '@import "tailwindcss";\n');
    const result = run(dir, ["init"]);
    expect(result.status).toBe(0);
    const config = read(dir, "brand.config.ts");
    expect(config).toContain('name: "ui"');
    expect(config).toContain('html: "dist"');
    expect(config).toContain('stylesheet: "src/styles/global.css"');
    expect(config).toContain('name: "repo"');
    expect(config).toContain('enable: ["comments"]');
    expect(config).toContain('profile: "hmziq"');
    expect(config).not.toContain('rules: ["colors", "motion", "labels", "scale", "scale-names", "classes", "comments"');
    const bunfig = read(dir, "bunfig.toml");
    expect(bunfig).toContain("[fmt]");
    expect(bunfig).toContain("printWidth = 120");
    expect(bunfig).toContain("[lint]");
    expect(bunfig).toContain('"typescript/no-explicit-any" = "error"');
    expect(bunfig).toContain('"typescript/no-floating-promises" = "error"');
    expect(existsSync(join(dir, "oxlint.config.ts"))).toBe(false);
    expect(existsSync(join(dir, ".oxfmtrc.json"))).toBe(false);
    expect(result.output).toContain("@hmziqrs/brand-check/tsconfig.strict.json");
  });

  test("node init scaffolds oxlint.config.ts and .oxfmtrc.json instead of bunfig.toml", () => {
    const dir = fixture();
    expect(runInit(["--non-ui"], dir, true, false)).toBe(0);
    expect(read(dir, "oxlint.config.ts")).toContain("@hmziqrs/brand-check/oxlint/type-aware");
    expect(JSON.parse(read(dir, ".oxfmtrc.json")).printWidth).toBe(120);
    expect(existsSync(join(dir, "bunfig.toml"))).toBe(false);
  });

  test("bun init appends to an existing bunfig.toml without clobbering [install]", () => {
    const dir = fixture();
    write(dir, "bunfig.toml", "[install]\nexact = true\n");
    expect(run(dir, ["init", "--non-ui"]).status).toBe(0);
    const bunfig = read(dir, "bunfig.toml");
    expect(bunfig).toContain("[install]\nexact = true");
    expect(bunfig).toContain("[fmt]");
    expect(bunfig).toContain("[lint]");
  });

  test("bun init skips bunfig.toml with [fmt] or [lint] unless --force replaces only those sections", () => {
    const dir = fixture();
    write(dir, "bunfig.toml", "[install]\nexact = true\n\n[fmt]\nprintWidth = 80\n");
    const skipped = run(dir, ["init", "--non-ui"]);
    expect(skipped.status).toBe(0);
    expect(skipped.output).toContain("skipped bunfig.toml");
    expect(read(dir, "bunfig.toml")).toContain("printWidth = 80");

    expect(run(dir, ["init", "--non-ui", "--force"]).status).toBe(0);
    const updated = read(dir, "bunfig.toml");
    expect(updated).toContain("[install]\nexact = true");
    expect(updated).toContain("printWidth = 120");
    expect(updated).not.toContain("printWidth = 80");
    expect(updated).toContain("[lint]");
  });

  test("UI init without Tailwind leaves the classes rule off", () => {
    const dir = fixture(["brand-check"]);
    write(dir, "src/clean.ts", 'export const accent = "text-foreground";\n');
    expect(run(dir, ["init"]).status).toBe(0);
    const config = read(dir, "brand.config.ts");
    expect(config).not.toContain("classes");
    expect(config).not.toContain("stylesheet");
    const checked = run(dir, ["check", "src/clean.ts"]);
    expect(checked.status).toBe(0);
    expect(checked.output).not.toContain("classes rule");
  });

  test("UI init ignores a stylesheet without Tailwind", () => {
    const dir = fixture();
    write(dir, "src/styles/global.css", "body { color: black; }\n");
    expect(run(dir, ["init"]).status).toBe(0);
    const config = read(dir, "brand.config.ts");
    expect(config).not.toContain("classes");
    expect(config).not.toContain("stylesheet");
  });

  test("non-ui keeps only comments and suppressions", () => {
    const dir = fixture();
    const result = run(dir, ["init", "--non-ui"]);
    expect(result.status).toBe(0);
    const config = read(dir, "brand.config.ts");
    expect(config).toContain('rules: ["suppressions"]');
    expect(config).toContain('enable: ["comments"]');
    expect(config).not.toContain("html:");
    expect(config).not.toContain("stylesheet:");
  });

  test("adds the i18n scope when the project has project.inlang", () => {
    const dir = fixture();
    write(dir, "project.inlang/settings.json", "{}\n");
    expect(runInit(["--non-ui"], dir, false)).toBe(0);
    const config = read(dir, "brand.config.mjs");
    expect(config).toContain('enable: ["messages", "locale-links", "intl", "rtl", "literal-text"]');
    expect(config).toContain('warn: ["rtl", "literal-text"]');
    expect(config).toContain('"**/paraglide/**"');
    write(dir, "src/clean.ts", "export const total = 1;\n");
    expect(run(dir, ["check", "src/clean.ts"]).status).toBe(0);
  });

  test("leaves the i18n scope out without project.inlang", () => {
    const dir = fixture();
    expect(runInit([], dir, false)).toBe(0);
    expect(read(dir, "brand.config.mjs")).not.toContain("literal-text");
  });

  test("writes the three hmziq-brand rules into a new AGENTS.md", () => {
    const dir = fixture();
    expect(run(dir, ["init", "--non-ui"]).status).toBe(0);
    const agents = read(dir, "AGENTS.md");
    expect(agents.startsWith("# AGENTS.md\n\n- Before building UI")).toBe(true);
    for (const rule of consumerRules) expect(agents).toContain(`- ${rule}\n`);
    expect(agents).not.toContain("packages/brand-roster");
  });

  test("appends the missing hmziq-brand rules to an existing AGENTS.md without --force", () => {
    const dir = fixture();
    write(dir, "AGENTS.md", "# Rules\n\n- Keep this line.\n");
    expect(run(dir, ["init", "--non-ui"]).status).toBe(0);
    const agents = read(dir, "AGENTS.md");
    expect(agents).toBe(
      `# Rules\n\n- Keep this line.\n- ${consumerRules[0]}\n- ${consumerRules[1]}\n- ${consumerRules[2]}\n`,
    );
  });

  test("appends only the hmziq-brand rules that are missing", () => {
    const dir = fixture();
    write(dir, "AGENTS.md", `# Rules\n\n- ${consumerRules[0]}\n`);
    expect(run(dir, ["init", "--non-ui"]).status).toBe(0);
    expect(read(dir, "AGENTS.md")).toBe(
      `# Rules\n\n- ${consumerRules[0]}\n- ${consumerRules[1]}\n- ${consumerRules[2]}\n`,
    );
  });

  test("appends nothing when the existing AGENTS.md has all three rules", () => {
    const dir = fixture();
    const original = `# Rules\n\n- Keep this line.\n${consumerRules.map((rule) => `- ${rule}\n`).join("")}`;
    write(dir, "AGENTS.md", original);
    const result = run(dir, ["init", "--non-ui"]);
    expect(result.status).toBe(0);
    expect(result.output).toContain("skipped AGENTS.md (already has the hmziq-brand rules)");
    expect(read(dir, "AGENTS.md")).toBe(original);
  });

  test("keeps CRLF line endings when appending to an existing AGENTS.md", () => {
    const dir = fixture();
    write(dir, "AGENTS.md", "# Rules\r\n\r\n- Keep this line.\r\n");
    expect(run(dir, ["init", "--non-ui"]).status).toBe(0);
    expect(read(dir, "AGENTS.md")).toBe(
      `# Rules\r\n\r\n- Keep this line.\r\n- ${consumerRules[0]}\r\n- ${consumerRules[1]}\r\n- ${consumerRules[2]}\r\n`,
    );
  });

  test("adds a line break before the appended rules when AGENTS.md has no trailing newline", () => {
    const dir = fixture();
    write(dir, "AGENTS.md", "# Rules\n\n- Keep this line.");
    expect(run(dir, ["init", "--non-ui"]).status).toBe(0);
    expect(read(dir, "AGENTS.md")).toBe(
      `# Rules\n\n- Keep this line.\n- ${consumerRules[0]}\n- ${consumerRules[1]}\n- ${consumerRules[2]}\n`,
    );
  });

  test("creates CLAUDE.md importing @AGENTS.md and updates an existing CLAUDE.md idempotently", () => {
    const fresh = fixture();
    expect(run(fresh, ["init", "--non-ui"]).status).toBe(0);
    expect(read(fresh, "CLAUDE.md")).toBe("@AGENTS.md\n");

    const existing = fixture();
    write(existing, "CLAUDE.md", "# Project\n\nKeep this.\n");
    expect(run(existing, ["init", "--non-ui"]).status).toBe(0);
    expect(read(existing, "CLAUDE.md")).toBe("# Project\n\nKeep this.\n@AGENTS.md\n");
    const second = run(existing, ["init", "--non-ui"]);
    expect(second.status).toBe(0);
    expect(second.output).toContain("skipped CLAUDE.md (already imports @AGENTS.md)");
    expect(read(existing, "CLAUDE.md")).toBe("# Project\n\nKeep this.\n@AGENTS.md\n");
  });

  test("installs UI skills and references into .agents/skills and .claude/skills, and skips UI-only skills for --non-ui", () => {
    const uiDir = fixture();
    expect(run(uiDir, ["init"]).status).toBe(0);
    expect(existsSync(join(uiDir, ".agents/skills/brand-ui/SKILL.md"))).toBe(true);
    expect(existsSync(join(uiDir, ".claude/skills/brand-ui/SKILL.md"))).toBe(true);
    expect(existsSync(join(uiDir, ".agents/skills/brand-ui/references/performance-patterns.md"))).toBe(true);
    expect(existsSync(join(uiDir, ".agents/skills/brand-migrate/references/subagents.md"))).toBe(true);
    expect(existsSync(join(uiDir, ".agents/skills/brand-translate/SKILL.md"))).toBe(true);
    expect(existsSync(join(uiDir, ".agents/skills/brand-i18n-audit/SKILL.md"))).toBe(true);
    expect(read(uiDir, ".agents/skills/brand-ui/SKILL.md")).toContain("name: brand-ui");

    rmSync(join(uiDir, ".agents/skills/brand-migrate/references/subagents.md"));
    const staleCheck = run(uiDir, ["init"]);
    expect(staleCheck.status).toBe(0);
    expect(staleCheck.output).toContain(
      "skipped .agents/skills/brand-migrate/SKILL.md (exists; use --force to overwrite)",
    );
    expect(run(uiDir, ["init", "--force"]).status).toBe(0);
    expect(existsSync(join(uiDir, ".agents/skills/brand-migrate/references/subagents.md"))).toBe(true);

    const nonUiDir = fixture();
    expect(run(nonUiDir, ["init", "--non-ui"]).status).toBe(0);
    expect(existsSync(join(nonUiDir, ".agents/skills/brand-ui/SKILL.md"))).toBe(false);
    expect(existsSync(join(nonUiDir, ".claude/skills/brand-ui/SKILL.md"))).toBe(false);
    expect(existsSync(join(nonUiDir, ".agents/skills/brand-translate/SKILL.md"))).toBe(false);
    expect(existsSync(join(nonUiDir, ".agents/skills/brand-i18n-audit/SKILL.md"))).toBe(false);
    expect(existsSync(join(nonUiDir, ".agents/skills/brand-migrate/SKILL.md"))).toBe(true);
    expect(existsSync(join(nonUiDir, ".claude/skills/brand-migrate/SKILL.md"))).toBe(true);
    expect(existsSync(join(nonUiDir, ".agents/skills/brand-migrate/references/toolchain-and-perf.md"))).toBe(true);
  });

  test("writes the heading and all three rules into an empty existing AGENTS.md", () => {
    const dir = fixture();
    write(dir, "AGENTS.md", "");
    expect(run(dir, ["init", "--non-ui"]).status).toBe(0);
    expect(read(dir, "AGENTS.md")).toBe(
      `# AGENTS.md\n\n- ${consumerRules[0]}\n- ${consumerRules[1]}\n- ${consumerRules[2]}\n`,
    );
  });

  test("a second init run leaves an existing AGENTS.md unchanged", () => {
    const dir = fixture();
    write(dir, "AGENTS.md", "# Rules\r\n\r\n- Keep this line.");
    expect(run(dir, ["init", "--non-ui"]).status).toBe(0);
    const first = read(dir, "AGENTS.md");
    expect(run(dir, ["init", "--non-ui"]).status).toBe(0);
    expect(read(dir, "AGENTS.md")).toBe(first);
    for (const rule of consumerRules) expect(first.split(rule).length - 1).toBe(1);
  });

  test("--hook writes a PostToolUse hook", () => {
    const dir = fixture();
    expect(run(dir, ["init", "--non-ui", "--hook"]).status).toBe(0);
    const settings = JSON.parse(read(dir, ".claude/settings.json")) as {
      hooks: { PostToolUse: Array<{ hooks: Array<{ command: string }> }> };
    };
    expect(settings.hooks.PostToolUse[0]?.hooks[0]?.command).toBe(
      'cd "$CLAUDE_PROJECT_DIR" && ./node_modules/.bin/hmziq-brand hook',
    );
  });

  test("uses JavaScript configs without type stripping", () => {
    const dir = fixture(["brand-check"]);
    write(dir, "src/clean.ts", 'export const accent = "text-foreground";\n');
    expect(runInit(["--non-ui"], dir, false, false)).toBe(0);
    expect(read(dir, "brand.config.mjs")).toContain("export default");
    expect(read(dir, "oxlint.config.mjs")).toContain("export default");
    expect(() => read(dir, "brand.config.ts")).toThrow();
    expect(() => read(dir, "oxlint.config.ts")).toThrow();
    expect(run(dir, ["check", "src/clean.ts"]).status).toBe(0);
  });

  test("does not add a second brand config", () => {
    const dir = fixture();
    write(dir, "brand.config.ts", "keep me\n");
    expect(runInit(["--non-ui"], dir, false)).toBe(0);
    expect(read(dir, "brand.config.ts")).toBe("keep me\n");
    expect(() => read(dir, "brand.config.mjs")).toThrow();
  });

  test("does not add a second oxlint config", () => {
    const dir = fixture();
    write(dir, ".oxlintrc.json", '{"rules":{"no-debugger":"error"}}\n');
    const result = run(dir, ["init", "--non-ui"]);
    expect(result.status).toBe(0);
    expect(result.output).toContain("skipped oxlint.config.ts (.oxlintrc.json exists");
    expect(read(dir, ".oxlintrc.json")).toContain("no-debugger");
    expect(() => read(dir, "oxlint.config.ts")).toThrow();
  });

  test("never overwrites without --force", () => {
    const dir = fixture();
    write(dir, "brand.config.ts", "keep me\n");
    const result = run(dir, ["init", "--non-ui"]);
    expect(result.status).toBe(0);
    expect(read(dir, "brand.config.ts")).toBe("keep me\n");
    expect(result.output).toContain("skipped brand.config.ts");
    expect(run(dir, ["init", "--non-ui", "--force"]).status).toBe(0);
    expect(read(dir, "brand.config.ts")).not.toBe("keep me\n");
  });

  test("writes detected astro framework into AGENTS.md idempotently for UI projects", () => {
    const dir = fixture();
    write(dir, "astro.config.ts", "export default {};\n");
    expect(run(dir, ["init"]).status).toBe(0);
    const first = read(dir, "AGENTS.md");
    expect(first).toContain("- Framework: astro (auto-detected by hmziq-brand find/show).");
    expect(run(dir, ["init"]).status).toBe(0);
    expect(read(dir, "AGENTS.md")).toBe(first);
  });

  test("writes detected svelte framework from config or package.json into AGENTS.md", () => {
    const configDir = fixture();
    write(configDir, "svelte.config.js", "export default {};\n");
    expect(run(configDir, ["init"]).status).toBe(0);
    expect(read(configDir, "AGENTS.md")).toContain("- Framework: svelte (auto-detected by hmziq-brand find/show).");

    const pkgDir = fixture();
    write(
      pkgDir,
      "package.json",
      JSON.stringify({ name: "fixture", private: true, devDependencies: { "@sveltejs/kit": "^2.0.0" } }),
    );
    expect(run(pkgDir, ["init"]).status).toBe(0);
    expect(read(pkgDir, "AGENTS.md")).toContain("- Framework: svelte (auto-detected by hmziq-brand find/show).");
  });

  test("omits Framework line in AGENTS.md when both frameworks exist, neither exists, or --non-ui is passed", () => {
    const bothDir = fixture();
    write(bothDir, "astro.config.ts", "export default {};\n");
    write(bothDir, "svelte.config.js", "export default {};\n");
    expect(run(bothDir, ["init"]).status).toBe(0);
    expect(read(bothDir, "AGENTS.md")).not.toContain("Framework:");

    const nonUiDir = fixture();
    write(nonUiDir, "astro.config.ts", "export default {};\n");
    expect(run(nonUiDir, ["init", "--non-ui"]).status).toBe(0);
    expect(read(nonUiDir, "AGENTS.md")).not.toContain("Framework:");

    const noneDir = fixture();
    expect(run(noneDir, ["init"]).status).toBe(0);
    expect(read(noneDir, "AGENTS.md")).not.toContain("Framework:");
  });
});

describe("init in an existing Bun site", () => {
  const svelteSite = JSON.stringify(
    {
      name: "site",
      devDependencies: { "@sveltejs/kit": "^2.0.0", typescript: "npm:tsrs@7.1.0" },
    },
    null,
    2,
  );

  test("the generated bunfig.toml passes bun fmt --check", () => {
    const dir = fixture();
    expect(run(dir, ["init"]).status).toBe(0);
    const check = Bun.spawnSync([process.execPath, "fmt", "--no-script", "--check", "bunfig.toml"], { cwd: dir });
    expect(check.exitCode).toBe(0);
  });

  test("--force replaces [lint] and [fmt] but keeps their ignorePatterns and the other sections", () => {
    const dir = fixture();
    write(
      dir,
      "bunfig.toml",
      '[install]\nexact = true\n\n[fmt]\nignorePatterns = ["generated/**"]\n\n[lint]\nignorePatterns = [\n  "vendor/**",\n]\n',
    );
    expect(run(dir, ["init", "--force"]).status).toBe(0);
    const parsed = Bun.TOML.parse(read(dir, "bunfig.toml")) as {
      fmt?: { ignorePatterns: string[] };
      lint?: { ignorePatterns: string[] };
      install?: { exact: boolean };
    };
    expect(parsed.fmt?.ignorePatterns).toContain("generated/**");
    expect(parsed.lint?.ignorePatterns).toContain("vendor/**");
    expect(parsed.install).toEqual({ exact: true });
  });

  test("puts the skills at the top of the git repository", () => {
    const dir = fixture();
    mkdirSync(join(dir, ".git"));
    write(dir, "web/package.json", "{}");
    expect(run(join(dir, "web"), ["init"]).status).toBe(0);
    expect(existsSync(join(dir, ".agents/skills/brand-migrate/SKILL.md"))).toBe(true);
    expect(existsSync(join(dir, "web/.agents"))).toBe(false);
  });

  test("adds the tsrs patch to a SvelteKit site once, and doctor asks for it until then", () => {
    const dir = fixture();
    write(dir, "bun.lock", "");
    write(dir, "package.json", `${svelteSite}\n`);
    expect(run(dir, ["doctor"]).output).toContain("run hmziq-brand init, then bun install");
    expect(run(dir, ["init"]).output).toContain("run bun install to apply the patch");
    const manifest = read(dir, "package.json");
    expect(JSON.parse(manifest)).toEqual({
      ...(JSON.parse(svelteSite) as object),
      patchedDependencies: { "tsrs@7.1.0": "patches/tsrs@7.1.0.patch" },
    });
    expect(read(dir, "patches/tsrs@7.1.0.patch")).toBe(read(repository, "patches/tsrs@7.1.0.patch"));
    expect(run(dir, ["init"]).output).not.toContain("run bun install to apply the patch");
    expect(read(dir, "package.json")).toBe(manifest);
  });

  test("leaves a site's own tsrs patch alone, and doctor names a Dockerfile that forgets it", () => {
    const dir = fixture();
    write(dir, "bun.lock", "");
    write(dir, "patches/own.patch", "own");
    write(
      dir,
      "package.json",
      JSON.stringify({ ...JSON.parse(svelteSite), patchedDependencies: { "tsrs@7.1.0": "patches/own.patch" } }),
    );
    write(dir, "Dockerfile", "FROM oven/bun\nCOPY package.json bun.lock ./\nRUN bun install --frozen-lockfile\n");
    expect(run(dir, ["init"]).status).toBe(0);
    expect(read(dir, "patches/own.patch")).toBe("own");
    expect(existsSync(join(dir, "patches/tsrs@7.1.0.patch"))).toBe(false);
    expect(run(dir, ["doctor"]).output).toContain("Dockerfile runs bun install without patches/");
    write(dir, "Dockerfile", "FROM oven/bun\nCOPY patches ./patches\nRUN bun install --frozen-lockfile\n");
    expect(run(dir, ["doctor"]).output).not.toContain("without patches/");
  });

  test("withPatchEntry keeps other patches and the file's indent", () => {
    const text = '{\n\t"name": "a",\n\t"patchedDependencies": {\n\t\t"b@1.0.0": "patches/b.patch"\n\t}\n}\n';
    const next = withPatchEntry(text);
    expect(next).toContain('\n\t\t"tsrs@7.1.0": "patches/tsrs@7.1.0.patch",\n\t\t"b@1.0.0"');
    expect(withPatchEntry(next)).toBe(next);
  });
});

describe("lint", () => {
  test("bun lint accepts a tsconfig.json with contentMappers and still reports real errors", () => {
    const dir = fixture();
    write(dir, "bun.lock", "");
    write(
      dir,
      "tsconfig.json",
      '{"compilerOptions":{"strict":true,"types":[]},"include":["src"],"contentMappers":[{"extensions":[".astro"],"package":"@astrojs/ts-content-mapper"}]}',
    );
    write(dir, "src/ok.ts", "export const ok = 1;\n");
    const clean = run(dir, ["lint"]);
    expect(clean.output).not.toContain("runExternalCode");
    expect(clean.status).toBe(0);
    write(dir, "src/bad.ts", "export const value: any = 1;\n");
    write(dir, "src/bad.svelte", '<script lang="ts">\n  const a: any = 1;\n</script>\n\n<p>{a}</p>\n');
    const failed = run(dir, ["lint"]);
    expect(failed.status).toBe(1);
    expect(failed.output).toContain("src/bad.ts");
    expect(failed.output).toContain("src/bad.svelte");
    expect(readdirSync(dir).filter((name) => name.startsWith(".hmziq-brand-"))).toEqual([]);
  });

  test("runs the shared rules and merges a consumer config", () => {
    const dir = fixture(["brand-check", "oxlint"]);
    expect(run(dir, ["init", "--non-ui"]).status).toBe(0);
    write(dir, "src/bad.ts", "export const value: any = 1;\n");
    write(dir, "src/clean.ts", "export function add(a: number): number {\n  return a + 1;\n}\n");
    const bad = run(dir, ["lint", "src/bad.ts"]);
    expect(bad.status).toBe(1);
    expect(bad.output).toContain("no-explicit-any");
    expect(run(dir, ["lint", "src/clean.ts"]).status).toBe(0);
    rmSync(join(dir, "bunfig.toml"), { force: true });
    rmSync(join(dir, "oxlint.config.ts"), { force: true });
    write(dir, ".oxlintrc.json", '{\n  // consumer rules\n  "rules": { "no-debugger": "error" },\n}\n');
    write(dir, "src/debug.ts", "debugger;\n");
    const merged = run(dir, ["lint", "src/debug.ts"]);
    expect(merged.status).toBe(1);
    expect(merged.output).toContain("no-debugger");
  });

  test("a consumer oxlint config can extend the preset directly", () => {
    const dir = fixture(["brand-check", "oxlint"]);
    write(
      dir,
      "oxlint.config.ts",
      'import { defineConfig } from "oxlint";\nimport base from "@hmziqrs/brand-check/oxlint";\n\nexport default defineConfig({ extends: [base] });\n',
    );
    write(dir, "src/bad.ts", "export const value: any = 1;\n");
    const result = Bun.spawnSync([process.execPath, "lint", "--no-script", "src/bad.ts"], {
      cwd: dir,
      stdout: "pipe",
      stderr: "pipe",
    });
    expect(result.exitCode).toBe(1);
    expect(`${result.stdout.toString()}${result.stderr.toString()}`).toContain("no-explicit-any");
  });

  test("adds the type-aware preset only when oxlint-tsgolint is installed", async () => {
    for (const [links, aware] of [
      [["brand-check", "oxlint"], false],
      [["brand-check", "oxlint", "oxlint-tsgolint"], true],
    ] as const) {
      const dir = fixture(links);
      const setup = await prepareLint(["src"], dir);
      if (typeof setup === "string") throw new Error(setup);
      const config = setup.args[setup.args.indexOf("-c") + 1] ?? "";
      const source = read(dir, basename(config));
      setup.cleanup();
      expect(source).toContain('/oxlint.js"');
      expect(source.includes("type-aware.js")).toBe(aware);
      expect(setup.args.includes("--type-aware")).toBe(aware);
      expect(existsSync(config)).toBe(false);
    }
  });

  test("passes a consumer config that extends the preset with -c instead of wrapping it", async () => {
    const aware = fixture(["brand-check", "oxlint", "oxlint-tsgolint"]);
    write(
      aware,
      "oxlint.config.mjs",
      'import base from "@hmziqrs/brand-check/oxlint";\nimport typeAware from "@hmziqrs/brand-check/oxlint/type-aware";\n\nexport default { extends: [base, typeAware] };\n',
    );
    const awareSetup = await prepareLint(["src"], aware);
    if (typeof awareSetup === "string") throw new Error(awareSetup);
    awareSetup.cleanup();
    expect(awareSetup.args).toContain(join(aware, "oxlint.config.mjs"));
    expect(awareSetup.args).toContain("--type-aware");

    const dir = fixture(["brand-check", "oxlint"]);
    write(
      dir,
      "oxlint.config.mjs",
      'import base from "@hmziqrs/brand-check/oxlint";\n\nexport default { extends: [base], overrides: [{ files: ["**/src/**"], rules: { "no-console": "off" } }] };\n',
    );
    const setup = await prepareLint(["src"], dir);
    if (typeof setup === "string") throw new Error(setup);
    setup.cleanup();
    expect(setup.args).toContain(join(dir, "oxlint.config.mjs"));
    expect(readdirSync(dir).filter((name: string) => name.startsWith(".hmziq-brand-oxlint-"))).toEqual([]);
    write(dir, "src/log.ts", "console.log(1);\n");
    write(dir, "src/bad.ts", "export const value: any = 1;\n");
    expect(run(dir, ["lint", "src/log.ts"]).status).toBe(0);
    expect(run(dir, ["lint", "src/bad.ts"]).output).toContain("no-explicit-any");
  });

  test("wraps a consumer config with only the presets it does not extend", async () => {
    const dir = fixture(["brand-check", "oxlint", "oxlint-tsgolint"]);
    write(
      dir,
      "oxlint.config.mjs",
      'import base from "@hmziqrs/brand-check/oxlint";\n\nexport default { extends: [{ extends: [base] }] };\n',
    );
    const setup = await prepareLint(["src"], dir);
    if (typeof setup === "string") throw new Error(setup);
    const source = read(dir, basename(setup.args[setup.args.indexOf("-c") + 1] ?? ""));
    setup.cleanup();
    expect(source).toContain("type-aware.js");
    expect(source).not.toContain('/oxlint.js"');
    expect(source).toContain("oxlint.config.mjs");
  });

  test("extendsPreset matches by identity, by value and through nested extends", () => {
    expect(extendsPreset({ extends: [base] }, base)).toBe(true);
    expect(extendsPreset({ extends: [structuredClone(base)] }, base)).toBe(true);
    expect(extendsPreset({ extends: [{ extends: [base] }] }, base)).toBe(true);
    expect(extendsPreset({ extends: [typeAware] }, base)).toBe(false);
    expect(extendsPreset({ rules: {} }, base)).toBe(false);
    expect(extendsPreset(null, base)).toBe(false);
  });

  test("reports a TypeScript config Node cannot load", () => {
    expect(typescriptConfigError("/repo/oxlint.config.ts", false)).toContain("Node >=22.18");
    expect(typescriptConfigError("/repo/oxlint.config.ts", "strip")).toBeNull();
    expect(typescriptConfigError("/repo/oxlint.config.mjs", false)).toBeNull();
    expect(typescriptConfigError("/repo/.oxlintrc.json", false)).toBeNull();
  });

  test("honors a config passed on the command line", () => {
    const dir = fixture(["brand-check", "oxlint"]);
    write(dir, "custom.json", '{"rules":{"no-debugger":"error"}}\n');
    write(dir, "src/debug.ts", "debugger;\n");
    const result = run(dir, ["lint", "-c", "custom.json", "src/debug.ts"]);
    expect(result.status).toBe(1);
    expect(result.output).toContain("no-debugger");
  });

  test("falls back to bun lint when oxlint is not installed", () => {
    const dir = fixture();
    write(dir, "src/bad.ts", "export const value: any = 1;\n");
    const result = run(dir, ["lint", "src/bad.ts"]);
    expect(result.status).toBe(1);
    expect(result.output).toContain("no-explicit-any");
  });
});

describe("fmt", () => {
  test("formats and checks with the shared config", () => {
    const dir = fixture(["oxfmt"]);
    write(dir, "src/messy.ts", "const value={a:1,b:2}\n");
    expect(run(dir, ["fmt", "--check", "src/messy.ts"]).status).toBe(1);
    expect(run(dir, ["fmt", "src/messy.ts"]).status).toBe(0);
    expect(read(dir, "src/messy.ts")).toBe("const value = { a: 1, b: 2 };\n");
    expect(run(dir, ["fmt", "--check", "src/messy.ts"]).status).toBe(0);
  });

  test("a consumer config wins over the shared config", () => {
    const dir = fixture(["oxfmt"]);
    write(dir, ".oxfmtrc.json", '{ "singleQuote": true }\n');
    write(dir, "src/quotes.ts", 'const value = "hi";\n');
    expect(run(dir, ["fmt", "src/quotes.ts"]).status).toBe(0);
    expect(read(dir, "src/quotes.ts")).toBe("const value = 'hi';\n");
  });

  test("a local .oxfmtrc.json is merged on top of the shared config", () => {
    const dir = fixture(["oxfmt"]);
    write(dir, ".oxfmtrc.json", '{\n  // only ignores\n  "ignorePatterns": ["generated/**"],\n}\n');
    const long = `export const value = [${Array.from({ length: 9 }, (_, index) => `"item-${index}"`).join(", ")}];\n`;
    expect(long.length).toBeGreaterThan(100);
    expect(long.length).toBeLessThan(120);
    write(dir, "src/long.ts", long);
    write(dir, "generated/messy.ts", "const value={a:1}\n");
    write(dir, "dist/messy.js", "const value={a:1}\n");
    write(dir, ".astro/messy.ts", "const value={a:1}\n");
    const result = run(dir, ["fmt", "--check", "src", "generated", "dist", ".astro"]);
    expect(result.output).not.toContain("messy");
    expect(result.status).toBe(0);
    expect(read(dir, "src/long.ts")).toBe(long);
    expect(readdirSync(dir).filter((name: string) => name.startsWith(".hmziq-brand-oxfmt-"))).toEqual([]);
  });

  test("a local .oxfmtrc.json ignorePatterns still leaves the other files reported", () => {
    const dir = fixture(["oxfmt"]);
    write(dir, ".oxfmtrc.json", '{ "ignorePatterns": ["generated/**"] }\n');
    write(dir, "src/messy.ts", "const value={a:1}\n");
    write(dir, "generated/messy.ts", "const value={a:1}\n");
    const result = run(dir, ["fmt", "--check", "src", "generated"]);
    expect(result.status).toBe(1);
    expect(result.output).toContain("src/messy.ts");
    expect(result.output).not.toContain("generated/messy.ts");
    expect(readdirSync(dir).filter((name: string) => name.startsWith(".hmziq-brand-"))).toEqual([]);
  });

  test("the default ignores apply without a local config", () => {
    const dir = fixture(["oxfmt"]);
    write(dir, "src/clean.ts", "export const value = 1;\n");
    write(dir, "dist/messy.js", "const value={a:1}\n");
    write(dir, ".wrangler/messy.js", "const value={a:1}\n");
    const result = run(dir, ["fmt", "--check", "src", "dist", ".wrangler"]);
    expect(result.output).not.toContain("messy");
    expect(result.status).toBe(0);
  });

  test("mergeFmtConfig layers local keys and unions ignorePatterns", () => {
    const merged = mergeFmtConfig(
      { printWidth: 120, semi: true, ignorePatterns: ["**/dist/**"] },
      { semi: false, ignorePatterns: ["gen/**", "**/dist/**"] },
      ["tmp.json"],
    );
    expect(merged).toEqual({ printWidth: 120, semi: false, ignorePatterns: ["**/dist/**", "gen/**", "tmp.json"] });
  });

  test("falls back to bun fmt when oxfmt is not installed", () => {
    const dir = fixture();
    write(dir, "src/messy.ts", "const value={a:1,b:2}\n");
    expect(run(dir, ["fmt", "--check", "src/messy.ts"]).status).toBe(1);
    expect(run(dir, ["fmt", "src/messy.ts"]).status).toBe(0);
  });
});

describe("an interrupted run", () => {
  const tempConfigs = (dir: string): string[] =>
    readdirSync(dir).filter((name: string) => name.startsWith(".hmziq-brand-"));

  function slowTool(name: "oxfmt" | "oxlint"): string {
    const dir = fixture(["brand-check"]);
    write(
      dir,
      `node_modules/${name}/package.json`,
      JSON.stringify({ name, version: "0.0.0", bin: { [name]: `bin/${name}.js` } }),
    );
    write(dir, `node_modules/${name}/bin/${name}.js`, "setTimeout(() => {}, 30000);\n");
    return dir;
  }

  async function interrupt(command: "fmt" | "lint", signal: "SIGINT" | "SIGTERM" | "SIGHUP") {
    const dir = slowTool(command === "fmt" ? "oxfmt" : "oxlint");
    const cli = Bun.spawn([process.execPath, bin, command], { cwd: dir, stdout: "ignore", stderr: "ignore" });
    const started = Date.now();
    while (tempConfigs(dir).length === 0 && Date.now() - started < 10000) await Bun.sleep(20);
    const during = tempConfigs(dir);
    cli.kill(signal);
    const exitCode = await cli.exited;
    return { during, after: tempConfigs(dir), exitCode };
  }

  for (const command of ["fmt", "lint"] as const) {
    for (const [signal, code] of [
      ["SIGINT", 130],
      ["SIGTERM", 143],
      ["SIGHUP", 129],
    ] as const) {
      test(`${command} leaves no temp config in the project root after ${signal}`, async () => {
        const result = await interrupt(command, signal);
        expect(result.during).toHaveLength(1);
        expect(result.after).toEqual([]);
        expect(result.exitCode).toBe(code);
      });
    }
  }
});

describe("parseJsonc", () => {
  test("strips comments and trailing commas without touching strings", () => {
    const value = parseJsonc('{\n  // line\n  "a": "// not a comment",\n  /* block */ "b": 2,\n}\n');
    expect(value).toEqual({ a: "// not a comment", b: 2 });
  });
});

describe("check fix hints", () => {
  test("prints fix hint once per rule in text mode, includes fixes in json, and stays silent when passing", () => {
    const dir = fixture();
    write(dir, "src/bad.astro", '<p class="bg-green-500">a</p>\n<p class="bg-red-500">b</p>\n');
    write(dir, "src/clean.ts", "export const ok = 1;\n");

    const text = run(dir, ["check", "src/bad.astro", "--rules", "colors"]);
    expect(text.status).toBe(1);
    expect(text.output.match(/ {4}fix: /g)).toHaveLength(1);
    expect(text.output).toContain("    fix: replace raw color with a theme token");

    const jsonResult = run(dir, ["check", "src/bad.astro", "--rules", "colors", "--json"]);
    expect(jsonResult.status).toBe(1);
    const payload = JSON.parse(jsonResult.output) as { fixes: Record<string, string>; findings: unknown[] };
    expect(Object.keys(payload.fixes)).toEqual(["colors"]);
    expect(payload.fixes.colors).toContain("theme token");
    expect(payload.findings.length).toBeGreaterThan(0);

    const cleanText = run(dir, ["check", "src/clean.ts", "--rules", "colors"]);
    expect(cleanText.status).toBe(0);
    expect(cleanText.output).not.toContain("fix:");

    const cleanJson = run(dir, ["check", "src/clean.ts", "--rules", "colors", "--json"]);
    expect(cleanJson.status).toBe(0);
    const cleanPayload = JSON.parse(cleanJson.output) as { fixes: Record<string, string>; findings: unknown[] };
    expect(cleanPayload.fixes).toEqual({});
    expect(cleanPayload.findings).toEqual([]);
  });
});
