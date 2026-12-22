import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { ConfigError, findConfig, missingStylesheet, resolveScopes } from "../config.ts";
import type { LoadedConfig } from "../config.ts";
import { usageError, type Command } from "./command.ts";
import { siteChecks, type CheckResult } from "./doctor-site.ts";
import { detectFramework } from "./framework.ts";
import { checkLatest } from "./latest.ts";
import { registryFamilies, registryIndex } from "./registry.ts";
import { hasPackage, resolveTool } from "./tools.ts";

export const doctorUsage = `Usage: hmziq-brand doctor [options]

Checks config, framework, installed brand packages, stylesheet, lint/fmt tools, registry, and runtime.
Asks npm for the latest brand version; without a network that check only warns.
In the hmziq profile it also checks, when the site config or built pages exist:
  site       roster sites use the hmziq preset and the roster's maker
  textures   @hmziqrs/brand-textures is installed when the build uses a material
  favicon    favicon.svg is not the starter's icon, and has a material only when the site's roster entry does
  manifest   the web manifest's name is the site's name
  sitemap    the build has sitemap-index.xml and sitemap-0.xml, and robots.txt names the index
  dark-card  dark --card equals --background in the built CSS
When one of these fails on a build older than the sources or the installed kit, it says to rebuild first.

Options:
  --json      print compact JSON
  -h, --help  show this

Exit 0 when no check fails, 1 when any check fails, 2 for usage errors.`;

const brandPackages = [
  "@hmziqrs/brand-core",
  "@hmziqrs/brand-svelte",
  "@hmziqrs/brand-astro",
  "@hmziqrs/brand-check",
  "@hmziqrs/brand-textures",
] as const;

const defaultStylesheetPaths = ["src/styles/app.css", "src/styles/global.css", "src/app.css"] as const;
const tailwindImport = /@import\s+["']tailwindcss["']|@tailwind\s/;

function parseCli(argv: string[]) {
  return parseArgs({
    args: argv,
    allowPositionals: false,
    options: {
      json: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
}

function showPath(cwd: string, file: string): string {
  const rel = relative(cwd, file);
  return rel !== "" && !rel.startsWith("..") ? rel : file;
}

async function checkConfig(cwd: string): Promise<{ result: CheckResult; loaded: LoadedConfig | null }> {
  try {
    const loaded = await findConfig(cwd, cwd);
    if (loaded === null) {
      return {
        loaded: null,
        result: {
          id: "config",
          status: "warn",
          detail: "no brand config found",
          fix: "run hmziq-brand init",
        },
      };
    }
    const scopes = resolveScopes(loaded).length;
    const label = `${scopes} scope${scopes === 1 ? "" : "s"}`;
    return {
      loaded,
      result: { id: "config", status: "ok", detail: `${showPath(cwd, loaded.path)} (${label})` },
    };
  } catch (error) {
    const message = error instanceof ConfigError ? error.message : String(error);
    return {
      loaded: null,
      result: {
        id: "config",
        status: "fail",
        detail: message,
        fix: "fix the config error or re-run hmziq-brand init --force",
      },
    };
  }
}

function checkFramework(cwd: string): CheckResult {
  const fw = detectFramework(cwd, true);
  return { id: "framework", status: "ok", detail: fw };
}

function packageVersion(packageName: string, cwd: string): string | null {
  if (!hasPackage(packageName, cwd)) return null;
  try {
    const manifestPath = createRequire(join(resolve(cwd), "package.json")).resolve(`${packageName}/package.json`);
    const parsed = JSON.parse(readFileSync(manifestPath, "utf8")) as { version?: unknown };
    return typeof parsed.version === "string" ? parsed.version : "unknown";
  } catch {
    return "unknown";
  }
}

function installedPackages(cwd: string): Map<string, string> {
  return new Map(
    brandPackages.flatMap((name): [string, string][] => {
      const version = packageVersion(name, cwd);
      return version === null ? [] : [[name, version]];
    }),
  );
}

function checkPackages(packages: ReadonlyMap<string, string>): CheckResult {
  const installed = [...packages].map(([name, version]) => `${name}@${version}`);
  const versions = new Set([...packages.values()].filter((version) => version !== "unknown"));
  if (installed.length === 0) {
    return {
      id: "packages",
      status: "warn",
      detail: "none installed",
      fix: "install @hmziqrs/brand-core and @hmziqrs/brand-check",
    };
  }
  if (versions.size > 1) {
    return {
      id: "packages",
      status: "warn",
      detail: `version mismatch: ${installed.join(", ")}`,
      fix: "align all @hmziqrs/brand-* packages to the same version",
    };
  }
  return { id: "packages", status: "ok", detail: installed.join(", ") };
}

function inspectStylesheetContent(file: string, cwd: string): CheckResult {
  let content = "";
  try {
    content = readFileSync(file, "utf8");
  } catch {
    return {
      id: "stylesheet",
      status: "fail",
      detail: `cannot read ${showPath(cwd, file)}`,
      fix: "check stylesheet file permissions",
    };
  }
  const missing: string[] = [];
  if (!tailwindImport.test(content)) missing.push('@import "tailwindcss"');
  if (!content.includes("@hmziqrs/brand-core") && !content.includes("#brand/styles/")) {
    missing.push("@hmziqrs/brand-core");
  }
  if (missing.length > 0) {
    return {
      id: "stylesheet",
      status: "warn",
      detail: `${showPath(cwd, file)} missing ${missing.join(" and ")}`,
      fix: `add ${missing.join(" and ")} to ${showPath(cwd, file)}`,
    };
  }
  return { id: "stylesheet", status: "ok", detail: showPath(cwd, file) };
}

function checkStylesheet(cwd: string, loaded: LoadedConfig | null): CheckResult {
  const configured = loaded !== null ? [...new Set(resolveScopes(loaded).flatMap((scope) => scope.stylesheet))] : [];
  if (configured.length > 0) {
    const missing = missingStylesheet(configured);
    if (missing !== undefined) {
      return {
        id: "stylesheet",
        status: "fail",
        detail: `missing ${showPath(cwd, missing)}`,
        fix: "create the stylesheet or update scopes[].stylesheet in brand.config",
      };
    }
    const first = configured[0];
    return first !== undefined
      ? inspectStylesheetContent(first, cwd)
      : { id: "stylesheet", status: "ok", detail: "none" };
  }
  const fallback = defaultStylesheetPaths.map((path) => join(cwd, path)).find((path) => existsSync(path));
  if (fallback === undefined) {
    return {
      id: "stylesheet",
      status: "warn",
      detail: "no default stylesheet found",
      fix: "create src/styles/global.css or set scopes[].stylesheet in brand.config",
    };
  }
  return inspectStylesheetContent(fallback, cwd);
}

function checkTools(cwd: string): CheckResult {
  const oxlint = resolveTool("oxlint", "oxlint", "lint", cwd);
  const oxfmt = resolveTool("oxfmt", "oxfmt", "fmt", cwd);
  const parts: string[] = [];
  const missing: string[] = [];
  if (oxlint !== null) parts.push(`oxlint (${oxlint.kind})`);
  else missing.push("oxlint");
  if (oxfmt !== null) parts.push(`oxfmt (${oxfmt.kind})`);
  else missing.push("oxfmt");
  if (missing.length > 0) {
    return {
      id: "tools",
      status: "warn",
      detail: parts.length > 0 ? `${parts.join(", ")}; missing ${missing.join(", ")}` : `missing ${missing.join(", ")}`,
      fix: `install ${missing.join(" and ")} or run under Bun`,
    };
  }
  return { id: "tools", status: "ok", detail: parts.join(", ") };
}

function checkRegistry(): CheckResult {
  try {
    const index = registryIndex();
    const families = registryFamilies();
    return { id: "registry", status: "ok", detail: `${index.pieces.length} pieces, ${families.length} families` };
  } catch (error) {
    return {
      id: "registry",
      status: "fail",
      detail: error instanceof Error ? error.message : String(error),
      fix: "run bun run build to regenerate bundled registry files",
    };
  }
}

function checkRuntime(): CheckResult {
  const bunVersion = process.versions.bun;
  if (typeof bunVersion === "string") {
    return { id: "runtime", status: "ok", detail: `bun ${bunVersion}` };
  }
  const nodeVersion = process.versions.node;
  const [majorStr = "0", minorStr = "0"] = nodeVersion.split(".");
  const major = Number.parseInt(majorStr, 10);
  const minor = Number.parseInt(minorStr, 10);
  if (major > 22 || (major === 22 && minor >= 18)) {
    return { id: "runtime", status: "ok", detail: `node ${nodeVersion}` };
  }
  return {
    id: "runtime",
    status: "fail",
    detail: `node ${nodeVersion} (requires >= 22.18 or bun)`,
    fix: "upgrade to Node >= 22.18 or install Bun",
  };
}

function printText(checks: readonly CheckResult[]): void {
  for (const check of checks) {
    const badge = check.status === "ok" ? "ok  " : check.status === "warn" ? "warn" : "fail";
    console.log(`${badge}  ${check.id.padEnd(10)}  ${check.detail}`);
    if (check.fix !== undefined) console.log(`      ${"".padEnd(10)}  fix: ${check.fix}`);
  }
}

export async function runDoctor(argv: string[], cwd: string): Promise<number> {
  let parsed: ReturnType<typeof parseCli>;
  try {
    parsed = parseCli(argv);
  } catch (error) {
    return usageError(error, doctorUsage);
  }
  if (parsed.values.help) {
    console.log(doctorUsage);
    return 0;
  }
  const { result: configResult, loaded } = await checkConfig(cwd);
  const packages = installedPackages(cwd);
  const [latest, site] = await Promise.all([checkLatest(packages), siteChecks(cwd, loaded)]);
  const checks: CheckResult[] = [
    configResult,
    checkFramework(cwd),
    checkPackages(packages),
    ...(latest === undefined ? [] : [latest]),
    checkStylesheet(cwd, loaded),
    checkTools(cwd),
    checkRegistry(),
    checkRuntime(),
    ...site,
  ];
  const ok = !checks.some((item) => item.status === "fail");
  if (parsed.values.json) {
    console.log(JSON.stringify({ ok, checks }));
  } else {
    printText(checks);
  }
  return ok ? 0 : 1;
}

export const doctor: Command = {
  name: "doctor",
  summary: "check project config, packages, tools, icons, sitemap and built theme",
  usage: doctorUsage,
  run: runDoctor,
};
