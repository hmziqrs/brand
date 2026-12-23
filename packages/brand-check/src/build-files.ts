import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join, relative, sep } from "node:path";

export type Redirect = { from: string; to: string; status: number; test: RegExp };

export interface BuildFiles {
  dir: string;
  redirects: readonly Redirect[];
  onDemand: boolean;
  pages: readonly string[];
  fileFor(path: string): string | undefined;
  redirectFor(path: string): { to: string; status: number } | undefined;
}

const DEFAULT_REDIRECT_STATUS = 302;

function patternOf(from: string): RegExp {
  const escaped = from.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
  const source = escaped.replace(/\*/g, "(?<splat>.*)").replace(/:([a-zA-Z]\w*)/g, "(?<$1>[^/]+)");
  return new RegExp(`^${source}$`);
}

export function readRedirects(text: string): Redirect[] {
  return text.split("\n").flatMap((line) => {
    const [from, to, status] = line.trim().split(/\s+/);
    if (from === undefined || to === undefined || !from.startsWith("/")) return [];
    const code = Number.parseInt(status ?? "", 10);
    return [{ from, to, status: Number.isNaN(code) ? DEFAULT_REDIRECT_STATUS : code, test: patternOf(from) }];
  });
}

function decoded(path: string): string {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

function listFiles(dir: string): Set<string> {
  const entries = readdirSync(dir, { recursive: true, withFileTypes: true });
  return new Set(
    entries
      .filter((entry) => !entry.isDirectory())
      .map((entry) => `/${relative(dir, join(entry.parentPath, entry.name)).split(sep).join("/")}`),
  );
}

function rendersOnDemand(dir: string, files: ReadonlySet<string>): boolean {
  if (["/_worker.js", "/_worker.js/index.js", "/_routes.json"].some((name) => files.has(name))) return true;
  return basename(dir) === "client" && existsSync(join(dirname(dir), "server"));
}

export function readBuild(dir: string): BuildFiles {
  const files = listFiles(dir);
  const redirectsFile = join(dir, "_redirects");
  const redirects = files.has("/_redirects") ? readRedirects(readFileSync(redirectsFile, "utf8")) : [];
  return {
    dir,
    redirects,
    onDemand: rendersOnDemand(dir, files),
    pages: [...files]
      .filter((name) => name.endsWith(".html"))
      .map((name) => name.replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, ""))
      .sort(),
    fileFor(path) {
      const clean = decoded(path);
      const trimmed = clean.replace(/\/+$/, "");
      const candidates = clean.endsWith("/")
        ? [`${trimmed}/index.html`, `${trimmed}.html`]
        : [clean, `${clean}/index.html`, `${clean}.html`];
      const hit = candidates.find((candidate) => files.has(candidate));
      return hit === undefined ? undefined : join(dir, hit);
    },
    redirectFor(path) {
      const clean = decoded(path);
      for (const redirect of redirects) {
        const match = redirect.test.exec(clean);
        if (match === null) continue;
        const to = redirect.to.replace(/:([a-zA-Z]\w*)/g, (whole, name: string) => match.groups?.[name] ?? whole);
        return { to, status: redirect.status };
      }
      return undefined;
    },
  };
}
