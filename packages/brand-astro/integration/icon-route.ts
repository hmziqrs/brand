import { readFileSync } from "node:fs";
import { join } from "node:path";
import { iconContentType, webManifest } from "@hmziqrs/brand-core/icon-pack";
import { dir, files } from "virtual:hmziq/icons-server";
import { site } from "virtual:hmziq/site";

const fileSet = new Set(files);
const responseCache = new Map<string, { body: Uint8Array<ArrayBuffer> | string; headers: Record<string, string> }>();

export function iconResponse(name: string): Response {
  if (!dir || !fileSet.has(name)) return new Response("Not found", { status: 404 });
  const cached = responseCache.get(name);
  if (cached) return new Response(cached.body, { headers: cached.headers });
  const isManifest = name === "site.webmanifest";
  const headers = {
    "Content-Type": iconContentType(name),
    "Cache-Control": isManifest ? "public, max-age=3600" : "public, max-age=31536000, immutable",
  };
  const raw = readFileSync(join(dir, name));
  const body: Uint8Array<ArrayBuffer> | string = isManifest
    ? webManifest(raw.toString("utf8"), {
        name: site.name,
        shortName: site.shortName,
        base: import.meta.env.BASE_URL,
      })
    : new Uint8Array(raw);
  responseCache.set(name, { body, headers });
  return new Response(body, { headers });
}
