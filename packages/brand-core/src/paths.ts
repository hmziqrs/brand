// Base-path helpers shared by the kit, the integration and site config.
//
// Policy: the kit never rewrites a URL passed in as a prop. It only bases the
// URLs it invents itself (icons, manifest, default share images, feeds, the
// default home link) and paths that come from the site config.

/** True for URLs that must never be based: `scheme:`, `//host`, `#hash`, `?query`. */
export function isExternalPath(value: string): boolean {
  return /^[a-z][a-z\d+.-]*:/i.test(value) || value.startsWith("//") || value.startsWith("#") || value.startsWith("?");
}

/** Normalize a base to a leading slash, keeping a trailing slash only when given. "" becomes "/". */
function normalizeBase(base: string): string {
  const trimmed = base.trim();
  if (trimmed === "" || trimmed === "/" || trimmed === ".") return "/";
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

/**
 * Prefix a root-relative path with the site base.
 * External URLs (`https:`, `mailto:`, `//`, `#`, `?`) and relative paths (`a/b`, `./a`) pass through.
 * `joinBase("/blog", "/")` is `"/blog"`, `joinBase("/blog/", "/")` is `"/blog/"`.
 */
export function joinBase(base: string, path: string): string {
  if (isExternalPath(path) || !path.startsWith("/")) return path;
  const b = normalizeBase(base);
  if (b === "/") return path;
  if (path === "/") return b;
  return `${b.replace(/\/+$/, "")}${path}`;
}

/**
 * Remove the site base from a pathname, segment-aware: with base "/blog",
 * "/blog/a" becomes "/a", "/blog" and "/blog/" become "/", "/blogger" is untouched.
 */
export function stripBase(base: string, pathname: string): string {
  const b = normalizeBase(base).replace(/\/+$/, "");
  if (b === "") return pathname;
  if (pathname === b) return "/";
  if (pathname.startsWith(`${b}/`)) return pathname.slice(b.length) || "/";
  return pathname;
}

/**
 * Make a URL absolute against the site origin. Absolute URLs pass through,
 * protocol-relative URLs take the origin's protocol, paths resolve against the
 * origin's root (any path on `origin` is ignored, so base the path first).
 */
export function absoluteUrl(origin: string | URL, pathOrUrl: string): string {
  if (/^[a-z][a-z\d+.-]*:/i.test(pathOrUrl)) return pathOrUrl;
  const root = new URL(origin);
  if (pathOrUrl.startsWith("//")) return `${root.protocol}${pathOrUrl}`;
  const path = pathOrUrl.startsWith("/") || pathOrUrl.startsWith("?") || pathOrUrl.startsWith("#") ? pathOrUrl : `/${pathOrUrl}`;
  return new URL(path, root.origin).href;
}
