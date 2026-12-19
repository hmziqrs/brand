import { existsSync, readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { PackageJson } from "./types.ts";

const parent = fileURLToPath(new URL("..", import.meta.url));
export const kitRoot = realpathSync(existsSync(join(parent, "package.json")) ? parent : join(parent, ".."));
export const kitSrc = join(kitRoot, "src");

const require = createRequire(join(kitRoot, "package.json"));

export const coreRoot = packageRoot(require.resolve("@hmziqrs/brand-core/site"), "@hmziqrs/brand-core");
export const coreSrc = join(coreRoot, "src");
export const coreDist = join(coreRoot, "dist");
export const coreSources = existsSync(coreSrc) ? coreSrc : coreDist;

function packageRoot(file: string, name: string) {
  let dir = dirname(realpathSync(file));
  while (dir !== dirname(dir)) {
    const pkg = join(dir, "package.json");
    if (existsSync(pkg) && readJson(pkg).name === name) return dir;
    dir = dirname(dir);
  }
  throw new Error(`@hmziqrs/brand-astro: could not find the ${name} package folder`);
}

export function readJson(file: string): PackageJson {
  return JSON.parse(readFileSync(file, "utf8")) as PackageJson;
}

export function sitePackage(root: string): PackageJson | null {
  const file = join(root, "package.json");
  return existsSync(file) ? readJson(file) : null;
}

export function resolveFrom(specifier: string, root: string): string | null {
  for (const base of [join(root, "package.json"), join(kitRoot, "package.json")]) {
    try {
      return createRequire(base).resolve(specifier);
    } catch {}
  }
  return null;
}

export const requireFile = (file: string): unknown => createRequire(file)(file);
