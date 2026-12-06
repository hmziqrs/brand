import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { kitRoot, readJson } from "./paths.ts";
import type { AstroIntegrationLogger } from "astro";

const parts = (version: string): number[] => version.split(/[.-]/).slice(0, 3).map((n) => Number.parseInt(n, 10) || 0);

export function compareVersions(a: string, b: string) {
  const [x, y] = [parts(a), parts(b)];
  for (let i = 0; i < 3; i++) {
    const diff = (x[i] ?? 0) - (y[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export function breakingNotes(changelog: string, from: string, to: string): { version: string; notes: string[] }[] {
  const out: { version: string; notes: string[] }[] = [];
  const sections = changelog.split(/^## /m).slice(1);
  for (const section of sections) {
    const version = section.slice(0, section.indexOf("\n")).trim();
    if (!/^\d/.test(version) || compareVersions(version, from) <= 0 || compareVersions(version, to) > 0) continue;
    const entries = section.split(/^(?=- |#)/m).filter((entry) => entry.startsWith("- "));
    const notes = entries
      .map((entry) => entry.replace(/^- (?:[0-9a-f]{7,}: )?/, "").trimEnd())
      .filter((entry) => /^Breaking:/m.test(entry) || /^\s*Migrate:/m.test(entry));
    if (notes.length) out.push({ version, notes });
  }
  return out.toSorted((a, b) => compareVersions(a.version, b.version));
}

export function versionNotice({ codegenDir, logger }: { codegenDir: string; logger: AstroIntegrationLogger }) {
  const changelog = join(kitRoot, "CHANGELOG.md");
  if (!existsSync(changelog)) return;
  const current = readJson(join(kitRoot, "package.json")).version ?? "0.0.0";
  const store = join(codegenDir, "last-version.json");
  const last = existsSync(store) ? readJson(store).version : null;
  mkdirSync(codegenDir, { recursive: true });
  if (last === current) return;
  writeFileSync(store, `${JSON.stringify({ version: current }, null, 2)}\n`);
  if (!last || compareVersions(last, current) >= 0) return;
  const notes = breakingNotes(readFileSync(changelog, "utf8"), last, current);
  if (!notes.length) return;
  const text = notes.map(({ version, notes: list }) => `${version}\n${list.map((note) => `  ${note.replace(/\n/g, "\n  ")}`).join("\n\n")}`).join("\n\n");
  logger.warn(`The brand kit moved from ${last} to ${current}. Changes a site has to make:\n\n${text}\n`);
}
