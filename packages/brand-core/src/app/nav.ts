/**
 * Whether a nav item points at the current page: the paths match exactly, or the current path is
 * inside the link. With `exact`, only a real match counts ("/app" is not active on "/app/members";
 * "/" only matches itself).
 */
export function isActive(href: string, currentPath: string, exact?: boolean): boolean {
	// "/app/members/" and "/app/members" are the same link.
	const base = href.length > 1 && href.endsWith("/") ? href.slice(0, -1) : href;
	if (currentPath === base) return true;
	if (exact || base === "/") return false;
	return currentPath.startsWith(`${base}/`);
}
