import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

let dir = "";

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "brand-hook-"));
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const write = (root: string, path: string, text: string): string => {
  const file = join(root, path);
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, text);
  return file;
};

const git = (cwd: string, args: string[]): void => {
  const out = spawnSync("git", args, { cwd, encoding: "utf8" });
  if (out.status !== 0) throw new Error(out.stderr);
};

const repo = (name: string): string => {
  const root = join(dir, name);
  mkdirSync(root, { recursive: true });
  git(root, ["init", "-q"]);
  return root;
};

const commit = (root: string, message: string): void => {
  git(root, ["add", "-A"]);
  git(root, ["-c", "user.name=Hook", "-c", "user.email=hook@example.com", "commit", "-q", "-m", message]);
};

const config = (root: string, value: unknown): string => write(root, "brand.config.json", JSON.stringify(value));

const hook = (root: string, input: unknown, args: string[] = []) =>
  spawnSync(process.execPath, [join(import.meta.dir, "../bin/brand.ts"), "hook", ...args], {
    cwd: root,
    input: input === undefined ? "" : JSON.stringify(input),
    encoding: "utf8",
  });

const edited = (file: string): unknown => ({ tool_input: { file_path: file } });

describe("hook", () => {
  test("no-ops silently outside scopes and for unsupported files", () => {
    const root = repo("outside");
    config(root, { scopes: [{ paths: ["src"], rules: ["comments"] }] });
    write(root, "notes.md", "// note\n");
    write(root, "other/b.ts", "// note\nexport const b = 1;\n");
    write(root, "src/a.ts", "// note\nexport const a = 1;\n");

    const markdown = hook(root, edited(join(root, "notes.md")));
    expect(markdown.status).toBe(0);
    expect(markdown.stdout).toBe("");
    expect(markdown.stderr).toBe("");

    const outside = hook(root, edited(join(root, "other/b.ts")));
    expect(outside.status).toBe(0);
    expect(outside.stdout).toBe("");
    expect(outside.stderr).toBe("");

    const inside = hook(root, edited(join(root, "src/a.ts")));
    expect(inside.status).toBe(2);
  });

  test("does not run oxlint outside every scope", () => {
    const root = repo("scope-first");
    config(root, { scopes: [{ paths: ["src"], rules: ["comments"] }] });
    const marker = join(root, "oxlint-ran");
    const bin = write(root, "node_modules/.bin/oxlint", `#!/bin/sh\ntouch "${marker}"\nexit 1\n`);
    chmodSync(bin, 0o755);
    write(root, "other/b.ts", "// note\nexport const b = 1;\n");
    const outside = hook(root, edited(join(root, "other/b.ts")));
    expect(outside.status).toBe(0);
    expect(existsSync(marker)).toBe(false);
    write(root, "src/a.ts", "export const a = 1;\n");
    const inside = hook(root, edited(join(root, "src/a.ts")));
    expect(inside.status).toBe(2);
    expect(existsSync(marker)).toBe(true);
  });

  test("reports oxlint and brand findings from one edit together", () => {
    const root = repo("both");
    config(root, { scopes: [{ paths: ["src"], rules: ["comments"] }] });
    write(root, "src/bad.ts", "// note\nexport const value: any = 1;\n");
    const bin = write(root, "node_modules/.bin/oxlint", '#!/bin/sh\necho "fake oxlint ran" >&2\nexit 1\n');
    chmodSync(bin, 0o755);
    const out = hook(root, edited(join(root, "src/bad.ts")));
    expect(out.status).toBe(2);
    expect(out.stderr).toContain("fake oxlint ran");
    expect(out.stderr).toContain("comments");
    expect(out.stderr).toContain("note");
    expect(out.stderr).toContain("hmziq-brand check");
    expect(out.stderr).not.toContain("bun run lint");
  });

  test("a missing stylesheet fails the hook only where classes runs", () => {
    const root = repo("missing-sheet");
    config(root, { scopes: [{ name: "web", paths: ["src"], rules: ["classes"], stylesheet: "src/nope.css" }] });
    const file = write(root, "src/a.ts", "export const a = 1;\n");
    const out = hook(root, edited(file));
    expect(out.status).toBe(2);
    expect(out.stderr).toContain('scope "web" stylesheet does not exist');
  });

  test("reports only comments added since HEAD in a legacy file", () => {
    const root = repo("legacy");
    config(root, { scopes: [{ paths: ["src"], rules: ["comments", "suppressions"] }] });
    const file = write(root, "src/legacy.ts", "// legacy note\nexport const a = 1;\n");
    commit(root, "legacy file");

    expect(hook(root, edited(file)).status).toBe(0);

    write(root, "src/legacy.ts", "// legacy note\nexport const a = 1;\n// new note\nexport const b = 2;\n");
    const out = hook(root, edited(file));
    expect(out.status).toBe(2);
    expect(out.stderr).toContain("new note");
    expect(out.stderr).not.toContain("legacy note");
  });

  test("reports suppressions added since HEAD in a legacy file", () => {
    const root = repo("suppressions");
    config(root, { scopes: [{ paths: ["src"], rules: ["suppressions"] }] });
    const file = write(
      root,
      "src/legacy.ts",
      "export const a = 1;\n// eslint-disable-next-line no-console\nconsole.log(a);\n",
    );
    commit(root, "legacy suppression");

    expect(hook(root, edited(file)).status).toBe(0);

    write(
      root,
      "src/legacy.ts",
      "export const a = 1;\n// eslint-disable-next-line no-console\nconsole.log(a);\n// oxlint-disable-next-line\nexport const b = 2;\n",
    );
    const out = hook(root, edited(file));
    expect(out.status).toBe(2);
    const brandSection = out.stderr.slice(out.stderr.indexOf("Brand check failed"));
    expect(brandSection).toContain("oxlint-disable-next-line");
    expect(brandSection).not.toContain("eslint-disable-next-line");
  });

  test("the config since overrides the HEAD default and --since overrides both", () => {
    const root = repo("since");
    config(root, { since: "HEAD~1", scopes: [{ paths: ["src"], rules: ["comments"] }] });
    const file = write(root, "src/a.ts", "export const a = 1;\n");
    commit(root, "base");
    write(root, "src/a.ts", "// committed note\nexport const a = 1;\n");
    commit(root, "note");

    const fromConfig = hook(root, edited(file));
    expect(fromConfig.status).toBe(2);
    expect(fromConfig.stderr).toContain("committed note");

    const fromFlag = hook(root, edited(file), ["--since", "HEAD"]);
    expect(fromFlag.status).toBe(0);
    expect(fromFlag.stderr).toBe("");
  });

  test("--file checks without stdin", () => {
    const root = repo("files");
    config(root, { scopes: [{ paths: ["src"], rules: ["comments"] }] });
    write(root, "src/new.ts", "// new note\nexport const n = 1;\n");
    const out = hook(root, undefined, ["--file", "src/new.ts"]);
    expect(out.status).toBe(2);
    expect(out.stderr).toContain("new note");
  });

  test("reads Edit, Write, MultiEdit and edit-list stdin shapes", () => {
    const root = repo("shapes");
    config(root, { scopes: [{ paths: ["src"], rules: ["comments"] }] });
    const file = write(root, "src/shape.ts", "// note\nexport const a = 1;\n");
    const payloads = [
      { tool_input: { file_path: file, content: "// note\nexport const a = 1;\n" } },
      { tool_input: { file_path: file, edits: [{ old_string: "", new_string: "" }] } },
      { tool_input: { edits: [{ file_path: file }] } },
    ];
    for (const payload of payloads) {
      const out = hook(root, payload);
      expect(out.status).toBe(2);
      expect(out.stderr).toContain("shape.ts");
    }
  });

  test("honors scope exemptions", () => {
    const root = repo("exempt");
    config(root, { scopes: [{ paths: ["src"], rules: ["comments"], exempt: { comments: ["src/generated/**"] } }] });
    const file = write(root, "src/generated/a.ts", "// generated note\nexport const a = 1;\n");
    const out = hook(root, edited(file));
    expect(out.status).toBe(0);
    expect(out.stderr).toBe("");
  });

  test("allows why comments and exits silently", () => {
    const root = repo("clean");
    config(root, { scopes: [{ paths: ["src"], rules: ["comments"] }] });
    const file = write(root, "src/clean.ts", "// why: the guard lives in the caller\nexport const a = 1;\n");
    const out = hook(root, edited(file));
    expect(out.status).toBe(0);
    expect(out.stdout).toBe("");
    expect(out.stderr).toBe("");
  });

  test("runs oxlint when the project has it", () => {
    const root = repo("oxlint");
    config(root, { scopes: [{ paths: ["src"], rules: ["comments"] }] });
    const file = write(root, "src/a.ts", "export const a = 1;\n");
    const bin = write(root, "node_modules/.bin/oxlint", '#!/bin/sh\necho "fake oxlint ran" >&2\nexit 1\n');
    chmodSync(bin, 0o755);
    const out = hook(root, edited(file));
    expect(out.status).toBe(2);
    expect(out.stderr).toContain("fake oxlint ran");
  });

  test("a failing oxlint outside every scope stays a no-op", () => {
    const root = repo("oxlint-outside");
    config(root, { scopes: [{ paths: ["src"], rules: ["comments"] }] });
    const file = write(root, "tool.ts", "export const a = 1;\n");
    const bin = write(root, "node_modules/.bin/oxlint", '#!/bin/sh\necho "outside oxlint ran" >&2\nexit 1\n');
    chmodSync(bin, 0o755);
    const out = hook(root, edited(file));
    expect(out.status).toBe(0);
    expect(out.stdout).toBe("");
    expect(out.stderr).toBe("");
  });

  test("stays silent outside every scope when oxlint passes", () => {
    const root = repo("oxlint-outside-clean");
    config(root, { scopes: [{ paths: ["src"], rules: ["comments"] }] });
    const file = write(root, "tool.ts", "export const a = 1;\n");
    const bin = write(root, "node_modules/.bin/oxlint", "#!/bin/sh\nexit 0\n");
    chmodSync(bin, 0o755);
    const out = hook(root, edited(file));
    expect(out.status).toBe(0);
    expect(out.stdout).toBe("");
    expect(out.stderr).toBe("");
  });

  test("runs oxlint with the lint preset, and --type-aware only when oxlint-tsgolint is installed", () => {
    const root = repo("oxlint-preset");
    config(root, { scopes: [{ paths: ["src"], rules: ["comments"] }] });
    const file = write(root, "src/a.ts", "export const a = 1;\n");
    const bin = write(
      root,
      "node_modules/.bin/oxlint",
      '#!/bin/sh\necho "args: $*" >&2\nwhile [ $# -gt 0 ]; do if [ "$1" = "-c" ]; then cat "$2" >&2; fi; shift; done\nexit 1\n',
    );
    chmodSync(bin, 0o755);

    const plain = hook(root, edited(file));
    expect(plain.status).toBe(2);
    expect(plain.stderr).toContain("--deny-warnings");
    expect(plain.stderr).toContain("--report-unused-disable-directives-severity=error");
    expect(plain.stderr).toContain("oxlint.js");
    expect(plain.stderr).not.toContain("--type-aware");
    expect(plain.stderr).not.toContain("type-aware.js");

    write(root, "node_modules/oxlint-tsgolint/package.json", '{"name":"oxlint-tsgolint","version":"7.0.0"}\n');
    const aware = hook(root, edited(file));
    expect(aware.stderr).toContain("--type-aware");
    expect(aware.stderr).toContain("type-aware.js");
    expect(readdirSync(root).filter((name: string) => name.startsWith(".hmziq-brand-oxlint-"))).toEqual([]);
  });

  test("passes a consumer oxlint config that already extends the preset as it is", () => {
    const root = repo("oxlint-consumer");
    config(root, { scopes: [{ paths: ["src"], rules: ["comments"] }] });
    const file = write(root, "src/a.ts", "export const a = 1;\n");
    const preset = JSON.stringify(pathToFileURL(join(import.meta.dir, "../oxlint.js")).href);
    write(root, "oxlint.config.mjs", `import base from ${preset};\nexport default { extends: [base] };\n`);
    const bin = write(root, "node_modules/.bin/oxlint", '#!/bin/sh\necho "args: $*" >&2\nexit 1\n');
    chmodSync(bin, 0o755);
    const out = hook(root, edited(file));
    expect(out.stderr).toMatch(/ -c \S*oxlint-consumer\/oxlint\.config\.mjs /);
    expect(out.stderr).not.toContain(".hmziq-brand-oxlint-");
  });

  test("falls back to bun lint when oxlint is not installed", () => {
    const root = repo("bun-lint-fallback");
    config(root, { scopes: [{ paths: ["src"], rules: ["comments"] }] });
    const file = write(root, "src/bad.ts", "export const value: any = 1;\n");
    const out = hook(root, edited(file));
    expect(out.status).toBe(2);
    expect(out.stderr).toContain("bun lint failed");
    expect(out.stderr).toContain("no-explicit-any");
  });

  test("bun lint in the hook reads the site's bunfig.toml and ignores contentMappers", () => {
    const root = repo("bun-lint-mappers");
    config(root, { scopes: [{ paths: ["src"], rules: ["comments"] }] });
    write(
      root,
      "bunfig.toml",
      '[lint]\nplugins = ["typescript"]\n\n[lint.rules]\n"typescript/no-explicit-any" = "error"\n',
    );
    write(
      root,
      "tsconfig.json",
      '{"compilerOptions":{"strict":true,"types":[]},"include":["src"],"contentMappers":[{"extensions":[".astro"],"package":"@astrojs/ts-content-mapper"}]}',
    );
    const good = hook(root, edited(write(root, "src/good.ts", "export const value = 1;\n")));
    expect(good.stderr).toBe("");
    expect(good.status).toBe(0);
    const bad = hook(root, edited(write(root, "src/bad.ts", "export const value: any = 1;\n")));
    expect(bad.status).toBe(2);
    expect(bad.stderr).toContain("no-explicit-any");
    expect(bad.stderr).not.toContain("runExternalCode");
  });

  test("hook --help exits 0", () => {
    const out = hook(dir, undefined, ["--help"]);
    expect(out.status).toBe(0);
    expect(out.stdout).toContain("Usage: hmziq-brand hook");
  });
});
