import { readFileSync } from "node:fs";
import { join } from "node:path";
import { iconContentType, webManifest } from "@hmziqrs/brand-core/icon-pack";
import { dir, files } from "virtual:hmziq/icons-server";
import { site } from "virtual:hmziq/site";

export function iconResponse(name: string): Response {
  if (!dir || !files.includes(name)) return new Response("Not found", { status: 404 });
  const headers = { "Content-Type": iconContentType(name) };
  const body = readFileSync(join(dir, name));
  if (name === "site.webmanifest") {
    const text = webManifest(body.toString("utf8"), {
      name: site.name,
      shortName: site.shortName,
      base: import.meta.env.BASE_URL,
    });
    return new Response(text, { headers });
  }
  return new Response(body, { headers });
}
