// After a kit update, prints the `Breaking:` and `Migrate:` notes of every version
// between the one this site last ran and the current one, once. The last version
// seen is kept in the codegen dir. Silent when the kit has no CHANGELOG.md.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { kitRoot, readJson } from "./paths.js";

/** @param {string} version @returns {number[]} */
const parts = (version) => version.split(/[.-]/).slice(0, 3).map((n) => Number.parseInt(n, 10) || 0);

/** @param {string} a @param {string} b */
export function compareVersions(a, b) {
  const [x, y] = [parts(a), parts(b)];
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}

/**
 * The `Breaking:` entries (each with its `Migrate:` block) per version heading in a
 * Changesets CHANGELOG, for versions after `from` up to and including `to`.
 * @param {string} changelog
 * @param {string} from
 * @param {string} to
 * @returns {{ version: string; notes: string[] }[]}
 */
export function breakingNotes(changelog, from, to) {
  /** @type {{ version: string; notes: string[] }[]} */
  const out = [];
  const sections = changelog.split(/^## /m).slice(1);
  for (const section of sections) {
    const version = section.slice(0, section.indexOf("\n")).trim();
    if (!/^\d/.test(version) || compareVersions(version, from) <= 0 || compareVersions(version, to) > 0) continue;
    // A list entry runs from "- " at the start of a line to the next one or the next heading.
    const entries = section.split(/^(?=- |#)/m).filter((entry) => entry.startsWith("- "));
    const notes = entries
      .map((entry) => entry.replace(/^- (?:[0-9a-f]{7,}: )?/, "").trimEnd())
      .filter((entry) => /^Breaking:/m.test(entry) || /^\s*Migrate:/m.test(entry));
    if (notes.length) out.push({ version, notes });
  }
  return out.toSorted((a, b) => compareVersions(a.version, b.version));
}

/**
 * @param {{ codegenDir: string; logger: import("astro").AstroIntegrationLogger }} input
 */
export function versionNotice({ codegenDir, logger }) {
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
