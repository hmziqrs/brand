import { joinBase, stripBase as stripBaseFrom } from "@hmziqrs/brand-core/paths";

const base = (): string => import.meta.env.BASE_URL ?? "/";

export function withBase(path: string): string {
  return joinBase(base(), path);
}

export function stripBase(pathname: string): string {
  return stripBaseFrom(base(), pathname);
}
