export type TrailingSlash = "always" | "never" | "ignore";

const FILE_EXT = /\/[^/]+\.[a-z\d]+$/i;

export function isExternalPath(value: string): boolean {
  return /^[a-z][a-z\d+.-]*:/i.test(value) || value.startsWith("//") || value.startsWith("#") || value.startsWith("?");
}

function normalizeBase(base: string): string {
  const trimmed = base.trim();
  if (trimmed === "" || trimmed === "/" || trimmed === ".") return "/";
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

export function applyTrailingSlash(path: string, mode: TrailingSlash = "ignore"): string {
  if (mode === "ignore" || isExternalPath(path) || !path.startsWith("/")) return path;
  const suffixIndex = path.search(/[?#]/);
  const pathname = suffixIndex < 0 ? path : path.slice(0, suffixIndex);
  const suffix = suffixIndex < 0 ? "" : path.slice(suffixIndex);
  if (pathname === "/") return `/${suffix}`;
  if (mode === "never") return `${pathname.replace(/\/+$/, "") || "/"}${suffix}`;
  if (pathname.endsWith("/") || FILE_EXT.test(pathname)) return `${pathname}${suffix}`;
  return `${pathname}/${suffix}`;
}

export function joinBase(base: string, path: string): string {
  if (isExternalPath(path) || !path.startsWith("/")) return path;
  const b = normalizeBase(base);
  if (b === "/") return path;
  if (path === "/") return b;
  return `${b.replace(/\/+$/, "")}${path}`;
}

export function mapSrcset(srcset: string, map: (url: string) => string): string {
  return srcset
    .split(",")
    .map((candidate) => candidate.trim().replace(/^\S+/, (url) => map(url)))
    .join(", ");
}

export function stripBase(base: string, pathname: string): string {
  const b = normalizeBase(base).replace(/\/+$/, "");
  if (b === "") return pathname;
  if (pathname === b) return "/";
  if (pathname.startsWith(`${b}/`)) return pathname.slice(b.length) || "/";
  return pathname;
}

export function absoluteUrl(origin: string | URL, pathOrUrl: string): string {
  if (/^[a-z][a-z\d+.-]*:/i.test(pathOrUrl)) return pathOrUrl;
  const root = new URL(origin);
  if (pathOrUrl.startsWith("//")) return `${root.protocol}${pathOrUrl}`;
  const path =
    pathOrUrl.startsWith("/") || pathOrUrl.startsWith("?") || pathOrUrl.startsWith("#") ? pathOrUrl : `/${pathOrUrl}`;
  return new URL(path, root.origin).href;
}
