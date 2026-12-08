import { existsSync } from "node:fs";
import { dirname, join } from "node:path";

function findRoot(from: string): string {
  if (existsSync(join(from, "bun.lock"))) return from;
  const up = dirname(from);
  if (up === from) throw new Error("No bun.lock above the working directory: run from inside the brand repo.");
  return findRoot(up);
}

// why: a built page runs from dist/.prerender, so a path counted up from import.meta.url lands outside the repo.
export const root = findRoot(process.cwd());
