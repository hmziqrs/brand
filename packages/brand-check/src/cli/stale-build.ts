import { existsSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join, relative, resolve } from "node:path";

const sourceDirs = ["src", "public", "static"];
const generated = /(?:^|[\\/])paraglide(?:[\\/]|$)|\.d\.ts$/;
const kits = ["core", "astro", "svelte", "textures"].map((name) => `@hmziqrs/brand-${name}`);

const modified = (file: string): number => statSync(file).mtimeMs;
const filesIn = (dir: string): string[] =>
  existsSync(dir)
    ? readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name))
    : [];

function installedAt(name: string, cwd: string): number {
  try {
    // why: package managers restore a package's own modification times, so only the change time says when it was installed
    return statSync(createRequire(join(resolve(cwd), "package.json")).resolve(`${name}/package.json`)).ctimeMs;
  } catch {
    return 0;
  }
}

export function staleReason(cwd: string, dist: string): string | undefined {
  const built = Math.max(
    0,
    ...filesIn(dist)
      .filter((file) => file.endsWith(".html"))
      .map(modified),
  );
  const shown = relative(cwd, dist);
  const kit = kits.find((name) => installedAt(name, cwd) > built);
  if (kit !== undefined) return `${shown} is older than the installed ${kit}`;
  const source = sourceDirs
    .flatMap((dir) => filesIn(join(cwd, dir)))
    .find((file) => !generated.test(relative(cwd, file)) && modified(file) > built);
  return source === undefined ? undefined : `${shown} is older than ${relative(cwd, source)}`;
}
