import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import base from "../oxlint.js";
import typeAware from "../oxlint/type-aware.js";
import { runInit } from "../src/cli/init.ts";
import { typescriptConfigError } from "../src/cli/lint.ts";
import { parseJsonc } from "../src/cli/tools.ts";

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
    symlinkSync(target, link, "dir");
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
    const baseRules = Object.keys(base.rules ?? {});
    const aware = Object.keys(typeAware.rules ?? {});
    for (const rule of ["typescript/no-floating-promises", "typescript/await-thenable", "typescript/switch-exhaustiveness-check"]) {
      expect(baseRules).not.toContain(rule);
      expect(aware).toContain(rule);
    }
    expect(aware).toContain("typescript/consistent-return");
  });

  test("the strict tsconfig carries only strictness flags", () => {
    const strict = JSON.parse(read(packageRoot, "tsconfig.strict.json")) as { compilerOptions: Record<string, unknown> };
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
  });
});

describe("init", () => {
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
    expect(config).toContain('rules: ["colors", "motion", "labels", "scale", "scale-names", "classes", "above-h1"]');
    expect(config).not.toContain('rules: ["colors", "motion", "labels", "scale", "scale-names", "classes", "comments"');
    expect(read(dir, "oxlint.config.ts")).toContain("@hmziqrs/brand-check/oxlint/type-aware");
    expect(JSON.parse(read(dir, ".oxfmtrc.json")).printWidth).toBe(120);
    expect(result.output).toContain("@hmziqrs/brand-check/tsconfig.strict.json");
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

  test("--hook writes a PostToolUse hook", () => {
    const dir = fixture();
    expect(run(dir, ["init", "--non-ui", "--hook"]).status).toBe(0);
    const settings = JSON.parse(read(dir, ".claude/settings.json")) as { hooks: { PostToolUse: Array<{ hooks: Array<{ command: string }> }> } };
    expect(settings.hooks.PostToolUse[0]?.hooks[0]?.command).toBe('cd "$CLAUDE_PROJECT_DIR" && ./node_modules/.bin/hmziq-brand hook');
  });

  test("uses JavaScript configs without type stripping", () => {
    const dir = fixture(["brand-check"]);
    write(dir, "src/clean.ts", 'export const accent = "text-foreground";\n');
    expect(runInit(["--non-ui"], dir, false)).toBe(0);
    expect(read(dir, "brand.config.mjs")).toContain("export default");
    expect(read(dir, "oxlint.config.mjs")).toContain("defineConfig");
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
});

describe("lint", () => {
  test("runs the shared rules and merges a consumer config", () => {
    const dir = fixture(["brand-check", "oxlint"]);
    expect(run(dir, ["init", "--non-ui"]).status).toBe(0);
    write(dir, "src/bad.ts", "export const value: any = 1;\n");
    write(dir, "src/clean.ts", "export function add(a: number): number {\n  return a + 1;\n}\n");
    const bad = run(dir, ["lint", "src/bad.ts"]);
    expect(bad.status).toBe(1);
    expect(bad.output).toContain("no-explicit-any");
    expect(run(dir, ["lint", "src/clean.ts"]).status).toBe(0);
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
    const result = Bun.spawnSync([process.execPath, join(dir, "node_modules/oxlint/bin/oxlint"), "src/bad.ts"], { cwd: dir, stdout: "pipe", stderr: "pipe" });
    expect(result.exitCode).toBe(1);
    expect(`${result.stdout.toString()}${result.stderr.toString()}`).toContain("no-explicit-any");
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

  test("explains how to install oxlint", () => {
    const dir = fixture();
    const result = run(dir, ["lint"]);
    expect(result.status).toBe(2);
    expect(result.output).toContain("bun add -D oxlint");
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

  test("explains how to install oxfmt", () => {
    const dir = fixture();
    const result = run(dir, ["fmt"]);
    expect(result.status).toBe(2);
    expect(result.output).toContain("bun add -D oxfmt");
  });
});

describe("parseJsonc", () => {
  test("strips comments and trailing commas without touching strings", () => {
    const value = parseJsonc('{\n  // line\n  "a": "// not a comment",\n  /* block */ "b": 2,\n}\n');
    expect(value).toEqual({ a: "// not a comment", b: 2 });
  });
});
