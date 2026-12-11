export function isActive(href: string, currentPath: string, exact?: boolean): boolean {
  const base = href.length > 1 && href.endsWith("/") ? href.slice(0, -1) : href;
  if (currentPath === base) return true;
  if (exact || base === "/") return false;
  return currentPath.startsWith(`${base}/`);
}
