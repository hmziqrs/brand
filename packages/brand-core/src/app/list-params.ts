export type ListState = {
  q: string;
  filters: Record<string, string[]>;
  sort: string;
  page: number;
  perPage: number;
};

export const DEFAULT_PER_PAGE = 25;

const decode = (part: string) => {
  try {
    return decodeURIComponent(part.replace(/\+/g, " "));
  } catch {
    return part;
  }
};

function rawParams(search: string): [string, string][] {
  const at = search.indexOf("?");
  const query = (at === -1 ? search : search.slice(at + 1)).split("#")[0];
  if (!query) return [];
  return query
    .split("&")
    .filter(Boolean)
    .map((pair) => {
      const equals = pair.indexOf("=");
      return equals === -1 ? [pair, ""] : [pair.slice(0, equals), pair.slice(equals + 1)];
    });
}

export function readListParams(search: string, filterNames: string[]): ListState {
  const filters: Record<string, string[]> = {};
  for (const name of filterNames) filters[name] = [];

  let q = "";
  let sort = "";
  let page = 1;
  let perPage = DEFAULT_PER_PAGE;

  for (const [rawName, rawValue] of rawParams(search)) {
    const name = decode(rawName);
    if (name === "q") q = decode(rawValue);
    else if (name === "sort") sort = decode(rawValue);
    else if (name === "page") {
      const read = Number.parseInt(decode(rawValue), 10);
      if (Number.isFinite(read) && read >= 1) page = read;
    } else if (name === "per_page") {
      const read = Number.parseInt(decode(rawValue), 10);
      if (Number.isFinite(read) && read >= 1) perPage = read;
    } else if (name in filters) {
      filters[name] = [...(filters[name] ?? []), ...rawValue.split(",").map(decode)];
    }
  }
  return { q, filters, sort, page, perPage };
}

const pick = <T>(value: T | undefined, fallback: T): T => value ?? fallback;

function resetsPage(change: Partial<ListState>): boolean {
  if (change.page !== undefined) return false;
  return change.q !== undefined || change.sort !== undefined || change.filters !== undefined;
}

function hrefParams(state: ListState): string[] {
  const params: string[] = [];
  if (state.q) params.push(`q=${encodeURIComponent(state.q)}`);
  for (const [name, values] of Object.entries(state.filters)) {
    if (values.length) params.push(`${encodeURIComponent(name)}=${values.map(encodeURIComponent).join(",")}`);
  }
  if (state.sort) params.push(`sort=${encodeURIComponent(state.sort)}`);
  if (state.page > 1) params.push(`page=${state.page}`);
  if (state.perPage !== DEFAULT_PER_PAGE) params.push(`per_page=${state.perPage}`);
  return params;
}

function hrefJoiner(path: string): string {
  if (path.endsWith("?")) return "";
  if (path.includes("?")) return "&";
  return "?";
}

export function listHref(path: string, state: ListState, change: Partial<ListState> = {}): string {
  const next: ListState = {
    q: pick(change.q, state.q),
    filters: { ...state.filters, ...change.filters },
    sort: pick(change.sort, state.sort),
    page: pick(change.page, state.page),
    perPage: pick(change.perPage, state.perPage),
  };
  if (resetsPage(change)) next.page = 1;
  const params = hrefParams(next);
  if (!params.length) return path;
  return `${path}${hrefJoiner(path)}${params.join("&")}`;
}
