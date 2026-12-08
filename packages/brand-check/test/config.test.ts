import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ConfigError, defineConfig, findConfig, findConfigPath, loadConfig, profiles, resolveScopes, scopeExemption } from "../index.ts";

let dir = "";

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "brand-config-"));
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const write = (root: string, path: string, text: string): string => {
  const file = join(root, path);
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, text);
  return file;
};

const config = (root: string, name: string, value: unknown): string => write(root, name, JSON.stringify(value));

describe("discovery", () => {
  test("walks up from a target file to the nearest config", async () => {
    const root = join(dir, "walk");
    mkdirSync(root, { recursive: true });
    mkdirSync(join(root, ".git"));
    config(root, "brand.config.json", { scopes: [] });
    const file = write(root, "apps/web/src/a.astro", "<main></main>");
    const found = await findConfig(file, root);
    expect(found?.path).toBe(join(root, "brand.config.json"));
    expect(found?.dir).toBe(root);
  });

  test("prefers the nearest config over a parent", () => {
    const root = join(dir, "nearest");
    mkdirSync(join(root, ".git"), { recursive: true });
    config(root, "brand.config.json", { scopes: [] });
    config(root, "packages/site/brand.config.json", { scopes: [] });
    expect(findConfigPath(join(root, "packages/site/src"), root)).toBe(join(root, "packages/site/brand.config.json"));
  });

  test("stops at the repo root", () => {
    const root = join(dir, "boundary");
    config(root, "brand.config.json", { scopes: [] });
    mkdirSync(join(root, "repo/.git"), { recursive: true });
    expect(findConfigPath(join(root, "repo/src"), root)).toBeNull();
  });

  test("finds a package.json brand fallback", async () => {
    const root = join(dir, "pkg-walk");
    mkdirSync(join(root, ".git"), { recursive: true });
    write(root, "package.json", JSON.stringify({ brand: { check: { warn: ["labels"] } } }));
    const found = await findConfig(join(root, "src"), root);
    expect(found?.path).toBe(join(root, "package.json"));
    expect(found?.legacy?.warn).toEqual(["labels"]);
  });
});

describe("loading", () => {
  test("json, ts and mjs configs default-export the same shape", async () => {
    const root = join(dir, "formats");
    const json = config(root, "json/brand.config.json", { scopes: [{ paths: ["src"] }] });
    const ts = write(root, "ts/brand.config.ts", 'export default { scopes: [{ paths: ["src"] }] };\n');
    const js = write(root, "js/brand.config.js", 'module.exports = { scopes: [{ paths: ["src"] }] };\n');
    const mjs = write(root, "mjs/brand.config.mjs", 'export default { scopes: [{ paths: ["src"] }] };\n');
    for (const file of [json, ts, js, mjs]) {
      const loaded = await loadConfig(file);
      expect(loaded.config.scopes?.[0]?.paths).toEqual(["src"]);
    }
  });

  test("package.json brand.check keeps the old shape", async () => {
    const root = join(dir, "legacy");
    const file = write(
      root,
      "package.json",
      JSON.stringify({ brand: { check: { exempt: ["src/og/**"], warn: "labels", stylesheet: "src/app.css" } } }),
    );
    const loaded = await loadConfig(file);
    expect(loaded.legacy).toEqual({ exempt: ["src/og/**"], warn: ["labels"], stylesheet: ["src/app.css"] });
    expect(loaded.config).toEqual({});
  });

  test("package.json brand accepts the new shape too", async () => {
    const root = join(dir, "pkg-modern");
    const file = write(root, "package.json", JSON.stringify({ brand: { since: "HEAD~1", scopes: [{ paths: ["src"] }] } }));
    const loaded = await loadConfig(file);
    expect(loaded.legacy).toBeUndefined();
    expect(loaded.config.since).toBe("HEAD~1");
  });

  test("defineConfig returns the same object", () => {
    const value = { scopes: [{ paths: ["src"] }] };
    expect(defineConfig(value)).toBe(value);
  });
});

describe("validation", () => {
  const rejects = async (name: string, value: unknown, message: string) => {
    const root = join(dir, "invalid", name);
    const file = config(root, "brand.config.json", value);
    const error = await loadConfig(file).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ConfigError);
    expect((error as Error).message).toContain(message);
    expect((error as Error).message).toContain(file);
  };

  test("unknown top-level keys name the key", () => rejects("top", { scopes: [], extra: true }, "extra is unknown"));
  test("unknown scope keys name the path", () => rejects("scope", { scopes: [{ paths: ["src"], nope: 1 }] }, "scopes[0].nope is unknown"));
  test("paths must be strings", () => rejects("paths", { scopes: [{ paths: [1] }] }, "scopes[0].paths[0] must be a non-empty string"));
  test("paths must be an array", () => rejects("paths-array", { scopes: [{ paths: "src" }] }, "scopes[0].paths must be an array of strings"));
  test("paths is required", () => rejects("required", { scopes: [{}] }, "scopes[0].paths is required"));
  test("profile is hmziq or core", () => rejects("profile", { scopes: [{ paths: ["src"], profile: "house" }] }, 'scopes[0].profile must be "hmziq" or "core"'));
  test("rules must be known", () => rejects("rules", { scopes: [{ paths: ["src"], rules: ["nope"] }] }, "scopes[0].rules[0] must be one of"));
  test("rules must be an array", () => rejects("rules-array", { scopes: [{ paths: ["src"], rules: "colors" }] }, "scopes[0].rules must be an array of strings"));
  test("enable only takes opt-in rules", () => rejects("enable", { scopes: [{ paths: ["src"], enable: ["colors"] }] }, "scopes[0].enable only accepts opt-in rules (comments)"));
  test("exempt keys must be rules or star", () => rejects("exempt", { scopes: [{ paths: ["src"], exempt: { nope: ["a/**"] } }] }, "scopes[0].exempt.nope is not a rule"));
  test("exempt values must be globs", () => rejects("exempt-value", { scopes: [{ paths: ["src"], exempt: { colors: [true] } }] }, "scopes[0].exempt.colors[0] must be a non-empty string"));
  test("exempt values must be arrays", () => rejects("exempt-array", { scopes: [{ paths: ["src"], exempt: { colors: "src/**" } }] }, "scopes[0].exempt.colors must be an array of strings"));
  test("scopes must be an array", () => rejects("scopes", { scopes: {} }, "scopes must be an array"));
  test("the export must be an object", () => {
    const file = write(join(dir, "invalid", "bare"), "brand.config.json", "[]");
    return expect(loadConfig(file)).rejects.toThrow("must export a config object");
  });
  test("package.json without brand rejects", () => {
    const file = write(join(dir, "invalid", "no-brand"), "package.json", "{}");
    return expect(loadConfig(file)).rejects.toThrow('has no "brand" key');
  });
});

describe("scope resolution", () => {
  test("resolves paths, stylesheets, defines and the theme against the config directory", async () => {
    const root = join(dir, "resolve");
    const file = config(root, "brand.config.json", {
      since: "HEAD~1",
      theme: ["src/palette.css"],
      scopes: [{ name: "web", paths: ["apps/web/src"], html: "apps/web/dist", stylesheet: "apps/web/src/app.css", defines: ["packages/ui"], profile: "core" }],
    });
    const loaded = await loadConfig(file);
    const [scope] = resolveScopes(loaded);
    expect(scope).toMatchObject({
      name: "web",
      dir: root,
      config: file,
      paths: [join(root, "apps/web/src")],
      html: join(root, "apps/web/dist"),
      stylesheet: [join(root, "apps/web/src/app.css")],
      defines: [join(root, "packages/ui")],
      since: "HEAD~1",
    });
    expect(scope?.rules).toEqual(profiles.core);
    expect(scope?.sourceRules).toEqual(["colors", "motion", "classes", "comments", "suppressions"]);
    expect(scope?.htmlRules).toEqual(["above-h1"]);
    expect(scope?.exempt.colors).toEqual(["src/palette.css"]);
  });

  test("hmziq is the default profile and drops classes without a stylesheet", async () => {
    const root = join(dir, "profile-default");
    const file = config(root, "brand.config.json", { scopes: [{ paths: ["src"] }] });
    const [scope] = resolveScopes(await loadConfig(file));
    expect(scope?.rules).toEqual(["colors", "motion", "labels", "scale", "scale-names", "comments", "suppressions", "above-h1"]);
    expect(scope?.sourceRules).toEqual(["colors", "motion", "labels", "scale", "scale-names", "comments", "suppressions"]);
  });

  test("hmziq keeps classes with a stylesheet", async () => {
    const root = join(dir, "profile-classes");
    const file = config(root, "brand.config.json", { scopes: [{ paths: ["src"], stylesheet: "src/app.css" }] });
    const [scope] = resolveScopes(await loadConfig(file));
    expect(scope?.sourceRules).toContain("classes");
  });

  test("rules override the profile and enable adds opt-in rules", async () => {
    const root = join(dir, "override");
    const file = config(root, "brand.config.json", {
      scopes: [
        { paths: ["src"], rules: ["suppressions"], enable: ["comments"] },
        { paths: ["site"], rules: ["colors"], profile: "core" },
      ],
    });
    const scopes = resolveScopes(await loadConfig(file));
    expect(scopes[0]?.rules).toEqual(["suppressions", "comments"]);
    expect(scopes[1]?.rules).toEqual(["colors"]);
    expect(scopes[1]?.name).toBe("scope-2");
  });

  test("keeps explicit classes so the runner can demand a stylesheet", async () => {
    const root = join(dir, "explicit-classes");
    const file = config(root, "brand.config.json", { scopes: [{ paths: ["src"], rules: ["classes"] }] });
    const [scope] = resolveScopes(await loadConfig(file));
    expect(scope?.rules).toEqual(["classes"]);
  });

  test("per-rule exempt globs are relative to the config directory", async () => {
    const root = join(dir, "exempt");
    const file = config(root, "brand.config.json", {
      scopes: [{ paths: ["src"], exempt: { "*": ["src/all/**"], colors: ["src/og/**", "!src/og/keep/**"] } }],
    });
    const [scope] = resolveScopes(await loadConfig(file));
    if (scope === undefined) throw new Error("scope missing");
    const exempt = scopeExemption(scope);
    expect(exempt(join(root, "src/all/a.astro"), "labels")).toBe(true);
    expect(exempt(join(root, "src/og/a.astro"), "colors")).toBe(true);
    expect(exempt(join(root, "src/og/keep/a.astro"), "colors")).toBe(false);
    expect(exempt(join(root, "src/a.astro"), "colors")).toBe(false);
  });
});

describe("check command", () => {
  const cli = join(import.meta.dir, "../bin/brand.ts");
  const run = (args: string[], cwd: string) => spawnSync(process.execPath, [cli, ...args], { cwd, encoding: "utf8" });
  const label = '<span class="font-mono uppercase">x</span>\n';

  test("runs every scope in the nearest config", () => {
    const root = join(dir, "cli-scope");
    write(root, "src/a.astro", label);
    config(root, "brand.config.json", { scopes: [{ name: "web", paths: ["src"], profile: "hmziq" }] });
    const out = run(["check"], root);
    expect(out.status).toBe(1);
    expect(out.stdout).toContain("labels");
    expect(out.stdout).toContain("scopes: web");
  });

  test("core profile skips house rules", () => {
    const root = join(dir, "cli-core");
    write(root, "src/a.astro", label);
    config(root, "brand.config.json", { scopes: [{ name: "web", paths: ["src"], profile: "core" }] });
    const out = run(["check"], root);
    expect(out.status).toBe(0);
    expect(out.stdout).toContain("Brand check passed");
  });

  test("a scope rules list overrides the profile", () => {
    const root = join(dir, "cli-rules");
    write(root, "src/a.astro", label);
    config(root, "brand.config.json", { scopes: [{ name: "web", paths: ["src"], rules: ["comments"] }] });
    expect(run(["check"], root).status).toBe(0);
  });

  test("runs a scope's html directory when it exists", () => {
    const root = join(dir, "cli-html");
    write(root, "dist/index.html", "<!doctype html><html><body><main><p>Above</p><h1>T</h1></main></body></html>");
    config(root, "brand.config.json", { scopes: [{ name: "built", paths: [], html: "dist", rules: ["above-h1"] }] });
    const out = run(["check"], root);
    expect(out.status).toBe(1);
    expect(out.stdout).toContain("above-h1");
  });

  test("a scope warn turns its findings into warnings", () => {
    const root = join(dir, "cli-warn");
    write(root, "src/a.astro", label);
    config(root, "brand.config.json", { scopes: [{ name: "web", paths: ["src"], rules: ["labels"], warn: ["labels"] }] });
    const out = run(["check"], root);
    expect(out.status).toBe(0);
    expect(out.stdout).toContain("1 warning");
  });

  test("explicit classes without a stylesheet is a usage error", () => {
    const root = join(dir, "cli-classes");
    write(root, "src/a.astro", '<div class="bg-muted">x</div>\n');
    config(root, "brand.config.json", { scopes: [{ name: "web", paths: ["src"], rules: ["classes"] }] });
    const out = run(["check"], root);
    expect(out.status).toBe(2);
    expect(out.stderr).toContain("classes rule needs a Tailwind stylesheet");
  });

  test("unknown subcommands print usage and exit 2", () => {
    const out = run(["nope"], dir);
    expect(out.status).toBe(2);
    expect(out.stderr).toContain("Unknown command nope");
    expect(out.stderr).toContain("Usage: hmziq-brand <command>");
  });

  test("check --help exits 0", () => {
    const out = run(["check", "--help"], dir);
    expect(out.status).toBe(0);
    expect(out.stdout).toContain("Usage: hmziq-brand check");
  });
});
