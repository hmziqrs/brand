import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer, type RequestListener, type ServerResponse } from "node:http";
import { extname, join } from "node:path";
import { readBuild } from "../../build-files.ts";

export type Served = { origin: string; close: () => void };

const types: Readonly<Record<string, string>> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".wasm": "application/wasm",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};

function send(response: ServerResponse, status: number, file: string): void {
  response.writeHead(status, { "content-type": types[extname(file).toLowerCase()] ?? "application/octet-stream" });
  createReadStream(file).pipe(response);
}

async function listen(handler: RequestListener): Promise<Served> {
  const server = createServer(handler);
  await new Promise<void>((ready) => server.listen(0, "127.0.0.1", ready));
  const address = server.address();
  if (address === null || typeof address === "string") throw new Error("the review server has no port");
  return {
    origin: `http://127.0.0.1:${address.port}`,
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
}

export function serveBuild(dir: string, basePath = ""): Promise<Served> {
  const build = readBuild(dir);
  const notFound = build.fileFor("/404.html");
  return listen((request, response) => {
    const { pathname } = new URL(request.url ?? "/", "http://localhost");
    const inside = basePath === "" || pathname === basePath || pathname.startsWith(`${basePath}/`);
    const path = inside ? pathname.slice(basePath.length) || "/" : undefined;
    const file = path === undefined ? undefined : build.fileFor(path);
    if (file !== undefined) return send(response, 200, file);
    const redirect = path === undefined ? undefined : build.redirectFor(path);
    if (redirect !== undefined && redirect.status >= 300 && redirect.status < 400) {
      response.writeHead(redirect.status, { location: redirect.to });
      return response.end();
    }
    if (notFound !== undefined) return send(response, 404, notFound);
    response.writeHead(404);
    return response.end("Not found");
  });
}

export function serveImages(dir: string): Promise<Served> {
  return listen((request, response) => {
    const { pathname } = new URL(request.url ?? "/", "http://localhost");
    const file = join(dir, decodeURIComponent(pathname));
    if (file.startsWith(join(dir, "/")) && existsSync(file) && statSync(file).isFile())
      return send(response, 200, file);
    response.writeHead(404);
    return response.end();
  });
}
