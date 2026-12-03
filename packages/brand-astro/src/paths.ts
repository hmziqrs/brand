/**
 * Base-path helpers over Astro's `import.meta.env.BASE_URL`. The kit only bases
 * the URLs it invents itself and paths from the site config; it never rewrites a
 * URL passed in as a prop.
 */
import { joinBase, stripBase as stripBaseFrom } from "@hmziq/brand-core/paths";

const base = (): string => import.meta.env.BASE_URL ?? "/";

/** A root-relative path with the site base in front. Absolute URLs, `#`, `?` and relative paths pass through. */
export function withBase(path: string): string {
  return joinBase(base(), path);
}

/** A pathname without the site base, segment-aware ("/blog/a" becomes "/a" under "/blog"). */
export function stripBase(pathname: string): string {
  return stripBaseFrom(base(), pathname);
}
