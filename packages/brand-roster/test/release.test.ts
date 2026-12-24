import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseChangelog } from "../../brand-core/src/changelog.ts";

type Manifest = { name: string; private?: boolean; files?: string[] };

const repo = fileURLToPath(new URL("../../../", import.meta.url));
const changelog = readFileSync(join(repo, "CHANGELOG.md"), "utf8");
const links = new Map(
  [...changelog.matchAll(/^\[([^\]]+)\]: (\S+)$/gm)].map(([, label = "", href = ""]) => [label, href]),
);
const published = [...new Bun.Glob("packages/*/package.json").scanSync({ cwd: repo })]
  .map((path) => JSON.parse(readFileSync(join(repo, path), "utf8")) as Manifest)
  .filter((manifest) => manifest.private !== true);

describe("release files", () => {
  test("every published package ships the changelog", () => {
    expect(published.length).toBeGreaterThan(0);
    expect(published.filter(({ files }) => !files?.includes("CHANGELOG.md")).map(({ name }) => name)).toEqual([]);
  });

  test("every changelog release has a compare link and Unreleased starts at the latest", () => {
    const versions = parseChangelog(changelog).map((release) => release.v);
    expect(versions.filter((version) => !links.has(version))).toEqual([]);
    expect(links.get("Unreleased")).toEndWith(`/compare/@hmziqrs/brand-core@${versions[0]}...HEAD`);
  });
});
