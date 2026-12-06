export function isExternalPath(value: string): boolean {
  return /^[a-z][a-z\d+.-]*:/i.test(value) || value.startsWith("//") || value.startsWith("#") || value.startsWith("?");
}

function normalizeBase(base: string): string {
  const trimmed = base.trim();
  if (trimmed === "" || trimmed === "/" || trimmed === ".") return "/";
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

export function joinBase(base: string, path: string): string {
  if (isExternalPath(path) || !path.startsWith("/")) return path;
  const b = normalizeBase(base);
  if (b === "/") return path;
  if (path === "/") return b;
  return `${b.replace(/\/+$/, "")}${path}`;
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
  const path = pathOrUrl.startsWith("/") || pathOrUrl.startsWith("?") || pathOrUrl.startsWith("#") ? pathOrUrl : `/${pathOrUrl}`;
  return new URL(path, root.origin).href;
}
