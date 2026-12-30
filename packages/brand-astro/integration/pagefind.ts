import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { kitRoot } from "./paths.ts";
import type { BrandBuildDoneContext, ResolvedBrandOptions } from "./types.ts";

function isPagefindPackage(dir: string): boolean {
  const pkg = join(dir, "package.json");
  if (!existsSync(pkg)) return false;
  try {
    return (JSON.parse(readFileSync(pkg, "utf8")) as { name?: string }).name === "pagefind";
  } catch {
    return false;
  }
}

function nodeModulesAbove(start: string): string[] {
  const found: string[] = [];
  for (let dir = resolve(start); !found.includes(join(dir, "node_modules")); dir = dirname(dir)) {
    found.push(join(dir, "node_modules"));
  }
  return found;
}

function binaryIn(modules: string): string | undefined {
  const pkgRoot = join(modules, "pagefind");
  const candidates = [join(modules, ".bin/pagefind")];
  if (isPagefindPackage(pkgRoot)) {
    candidates.push(join(pkgRoot, "bin/pagefind"), join(pkgRoot, "bin/pagefind.exe"));
    const pkg = JSON.parse(readFileSync(join(pkgRoot, "package.json"), "utf8")) as {
      bin?: string | Record<string, string>;
    };
    const bin = typeof pkg.bin === "string" ? pkg.bin : pkg.bin?.pagefind;
    if (bin) candidates.push(join(pkgRoot, bin));
  }
  return candidates.find((candidate) => existsSync(candidate));
}

export function resolvePagefindBinary(root: string): string | null {
  for (const modules of [...nodeModulesAbove(root), ...nodeModulesAbove(kitRoot)]) {
    const binary = binaryIn(modules);
    if (binary) return binary;
  }
  return null;
}

export function runPagefind(args: {
  options: ResolvedBrandOptions;
  dir: URL;
  root: string;
  logger: BrandBuildDoneContext["logger"];
}): void {
  const { options, dir, root, logger } = args;
  if (!options.search) return;
  const siteDir = options.search.siteDir
    ? isAbsolute(options.search.siteDir)
      ? options.search.siteDir
      : resolve(root, options.search.siteDir)
    : fileURLToPath(dir);
  if (!existsSync(siteDir)) {
    logger.warn(`brand search: site directory ${siteDir} does not exist, so no search index was built.`);
    return;
  }
  const outputPath = options.search.outputPath
    ? isAbsolute(options.search.outputPath)
      ? options.search.outputPath
      : resolve(root, options.search.outputPath)
    : join(siteDir, "pagefind");
  const binary = resolvePagefindBinary(root);
  if (!binary) {
    logger.warn(
      "brand search: the pagefind binary is not installed, so no search index was built. Install pagefind in the site to enable it.",
    );
    return;
  }
  try {
    const result = spawnSync(binary, ["--site", siteDir, "--output-path", outputPath], { stdio: "inherit" });
    if (result.error) {
      logger.warn(`brand search: pagefind could not run (${result.error.message}), so no search index was built.`);
      return;
    }
    if (result.status !== 0) {
      logger.warn(
        `brand search: pagefind exited with ${result.status ?? "an unknown status"}, so the index may be incomplete.`,
      );
      return;
    }
    logger.info(`Built the pagefind index in ${outputPath}.`);
  } catch (error) {
    logger.warn(
      `brand search: pagefind could not run (${error instanceof Error ? error.message : String(error)}), so no search index was built.`,
    );
  }
}
