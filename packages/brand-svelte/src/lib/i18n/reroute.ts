export type LocalizedRerouteOptions = {
  locales: readonly string[];
  baseLocale?: string;
  paths?: readonly string[];
};

export function createLocalizedReroute({ locales, baseLocale = "en", paths }: LocalizedRerouteOptions) {
  const baseLower = baseLocale.toLowerCase();
  const nonBase = new Set(locales.map((l) => l.toLowerCase()).filter((l) => l !== baseLower));
  const rules = paths?.map((path) => ({ exact: path, prefix: path.endsWith("/") ? path : `${path}/` }));

  return ({ url }: { url: URL }): string | undefined => {
    const pathname = url.pathname;
    if (pathname.length < 2) return undefined;
    const slash2 = pathname.indexOf("/", 1);
    const first = (slash2 === -1 ? pathname.slice(1) : pathname.slice(1, slash2)).toLowerCase();
    if (!nonBase.has(first)) return undefined;
    const route = slash2 === -1 ? "/" : pathname.slice(slash2);
    if (rules && !rules.some((rule) => route === rule.exact || route.startsWith(rule.prefix))) return undefined;
    return route;
  };
}
