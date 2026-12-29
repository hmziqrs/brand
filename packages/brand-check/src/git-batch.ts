import { execFileSync } from "node:child_process";
import { relative, sep } from "node:path";
import type { ScanCache } from "./types.ts";

function toGitPath(top: string, file: string): string {
  const rel = relative(top, file);
  return sep === "/" ? rel : rel.split(sep).join("/");
}

function parseBatchOutput(
  buf: Buffer,
  entries: readonly { key: string; spec: string }[],
  sourcesAt: Map<string, string>,
): void {
  let offset = 0;
  for (const entry of entries) {
    if (offset >= buf.length) {
      sourcesAt.set(entry.key, "");
      continue;
    }
    const nl = buf.indexOf(10, offset);
    if (nl < 0) {
      sourcesAt.set(entry.key, "");
      break;
    }
    const header = buf.toString("utf8", offset, nl);
    offset = nl + 1;
    if (header.endsWith(" missing")) {
      sourcesAt.set(entry.key, "");
      continue;
    }
    const size = Number.parseInt(header.slice(header.lastIndexOf(" ") + 1), 10);
    if (!Number.isFinite(size) || size < 0 || offset + size > buf.length) {
      sourcesAt.set(entry.key, "");
      break;
    }
    sourcesAt.set(entry.key, buf.toString("utf8", offset, offset + size));
    offset += size + 1;
  }
}

export function prefetchSourcesAt(rev: string, files: readonly string[], top: string | null, cache: ScanCache): void {
  if (top === null || files.length < 2) return;
  const prefix = top.endsWith(sep) ? top : `${top}${sep}`;
  const pending: { key: string; spec: string }[] = [];
  for (const file of files) {
    if (!file.startsWith(prefix)) continue;
    const key = `${rev}\0${file}`;
    if (cache.sourcesAt.has(key)) continue;
    pending.push({ key, spec: `${rev}:${toGitPath(top, file)}` });
  }
  if (pending.length < 2) return;
  try {
    const input = `${pending.map((entry) => entry.spec).join("\n")}\n`;
    const buf = execFileSync("git", ["cat-file", "--batch"], {
      cwd: top,
      input,
      stdio: ["pipe", "pipe", "ignore"],
      maxBuffer: 1 << 27,
    });
    parseBatchOutput(buf, pending, cache.sourcesAt);
  } catch {}
}
