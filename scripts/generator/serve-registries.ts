import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));
const dir = join(root, "dist/registries");
const withoutCore = process.argv.includes("--without-core");
const quiet = process.argv.includes("--quiet");
const log = (line: string): void => {
  if (!quiet) console.log(line);
};

const types: Record<string, string> = { ".json": "application/json", ".css": "text/css" };

type ServedItem = { dependencies?: string[] };
type Request = { method?: string; url?: string };
type Response = {
  writeHead(status: number, headers?: Record<string, string>): unknown;
  end(data?: Uint8Array | string): unknown;
};

function stripCore(json: ServedItem | ServedItem[]): ServedItem | ServedItem[] {
  const strip = (deps: string[] | undefined): string[] | undefined =>
    deps?.filter((d) => !d.startsWith("@hmziqrs/brand-core@"));
  if (Array.isArray(json)) for (const item of json) item.dependencies = strip(item.dependencies);
  else json.dependencies = strip(json.dependencies);
  return json;
}

async function handle(req: Request, res: Response): Promise<void> {
  try {
    const pathname = decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname).replace(/^\/+/, "");
    const path = resolve(dir, pathname);
    if (!path.startsWith(`${resolve(dir)}${sep}`)) throw new Error("not found");
    const info = await stat(path).catch(() => null);
    if (!info?.isFile()) throw new Error("not found");
    let body = await readFile(path);
    if (withoutCore && path.endsWith(".json")) {
      const served: ServedItem | ServedItem[] = JSON.parse(body.toString());
      body = Buffer.from(JSON.stringify(stripCore(served)));
    }
    res.writeHead(200, { "content-type": types[path.slice(path.lastIndexOf("."))] ?? "application/octet-stream" });
    res.end(body);
    log(`${req.method} ${req.url} -> 200`);
  } catch {
    res.writeHead(404);
    res.end("not found");
    log(`${req.method} ${req.url} -> 404`);
  }
}

const server = createServer((req, res) => {
  handle(req, res).catch(() => {
    try {
      res.writeHead(500);
      res.end();
    } catch {}
  });
});
server.listen(0, "127.0.0.1", () => {
  console.log(`LISTENING ${(server.address() as { port: number }).port}`);
});
