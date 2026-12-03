// Where the kit, core and the site live on disk.
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** The kit package folder (packages/brand-astro or node_modules/@hmziq/brand-astro), real path. */
export const kitRoot = realpathSync(fileURLToPath(new URL("..", import.meta.url)));
/** The kit's source folder: what `#brand/*` points at. */
export const kitSrc = join(kitRoot, "src");

const require = createRequire(join(kitRoot, "package.json"));

/** Core's package folder, resolved from the kit, real path. */
export const coreRoot = packageRoot(require.resolve("@hmziq/brand-core/site"), "@hmziq/brand-core");
export const coreSrc = join(coreRoot, "src");

/**
 * The folder of the package named `name` that holds `file`.
 * @param {string} file
 * @param {string} name
 */
function packageRoot(file, name) {
  let dir = dirname(realpathSync(file));
  while (dir !== dirname(dir)) {
    const pkg = join(dir, "package.json");
    if (existsSync(pkg) && readJson(pkg).name === name) return dir;
    dir = dirname(dir);
  }
  throw new Error(`@hmziq/brand-astro: could not find the ${name} package folder`);
}

/**
 * @param {string} file
 * @returns {any}
 */
export function readJson(file) {
  return JSON.parse(readFileSync(file, "utf8"));
}

/** @param {string} root @returns {Record<string, any> | null} */
export function sitePackage(root) {
  const file = join(root, "package.json");
  return existsSync(file) ? readJson(file) : null;
}

/**
 * Resolves a package from the site first, then from the kit. Returns the entry file or null.
 * @param {string} specifier
 * @param {string} root
 * @returns {string | null}
 */
export function resolveFrom(specifier, root) {
  for (const base of [join(root, "package.json"), join(kitRoot, "package.json")]) {
    try {
      return createRequire(base).resolve(specifier);
    } catch {
      // try the next base
    }
  }
  return null;
}

/** @param {string} path */
export const slash = (path) => path.replace(/\\/g, "/");
