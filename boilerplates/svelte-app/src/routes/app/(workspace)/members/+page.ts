import { readListParams } from "@hmziqrs/brand-core/app/list-params";
import type { PageLoadEvent } from "./$types";

export function load({ url }: PageLoadEvent) {
  return {
    list: readListParams(url.search, ["role", "status"]),
  };
}
