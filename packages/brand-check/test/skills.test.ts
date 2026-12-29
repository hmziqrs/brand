import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const skillsRoot = fileURLToPath(new URL("../../../skills", import.meta.url));
const allowedFrontmatterKeys = new Set([
  "name",
  "description",
  "license",
  "allowed-tools",
  "metadata",
  "compatibility",
]);
const kebabCase = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const excludedDirs = new Set(["evals", "__pycache__", "node_modules"]);
const internalLeaks = [
  "bun run --cwd apps/site",
  "scripts/lint-brand.ts",
  "sync-kits.ts",
  ".github/REPOSITORY_STANDARD.md",
];
const bareSkillsPath = /(?<![./])skills\/brand-[a-z0-9-]+\//;

function walkFiles(dir: string, root = dir): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (excludedDirs.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full, root));
    else out.push(relative(root, full).split("\\").join("/"));
  }
  return out.toSorted();
}

function parseFrontmatter(text: string): Record<string, unknown> {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  expect(match).not.toBeNull();
  const parsed: unknown = Bun.YAML.parse(match?.[1] ?? "");
  expect(typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)).toBe(true);
  return parsed as Record<string, unknown>;
}

const skillDirs = readdirSync(skillsRoot, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .toSorted();

describe("bundled skills meet skill-creator standards", () => {
  test("ships the expected skills", () => {
    expect(skillDirs).toEqual(["brand-i18n-audit", "brand-migrate", "brand-translate", "brand-ui"]);
  });

  for (const dirName of skillDirs) {
    describe(dirName, () => {
      const skillDir = join(skillsRoot, dirName);
      const skillMd = join(skillDir, "SKILL.md");
      const files = walkFiles(skillDir);
      const content = readFileSync(skillMd, "utf8");
      const frontmatter = parseFrontmatter(content);

      test("contains exactly one SKILL.md at the skill root", () => {
        expect(existsSync(skillMd)).toBe(true);
        expect(files.filter((file) => file.endsWith("SKILL.md"))).toEqual(["SKILL.md"]);
      });

      test("uses valid YAML frontmatter within spec limits", () => {
        for (const key of Object.keys(frontmatter)) {
          expect(allowedFrontmatterKeys.has(key)).toBe(true);
        }
        const name = frontmatter.name;
        const description = frontmatter.description;
        expect(typeof name).toBe("string");
        expect(typeof description).toBe("string");
        if (typeof name !== "string" || typeof description !== "string") return;
        expect(name).toBe(dirName);
        expect(kebabCase.test(name)).toBe(true);
        expect(name.length).toBeLessThanOrEqual(64);
        expect(description.length).toBeGreaterThanOrEqual(80);
        expect(description.length).toBeLessThanOrEqual(1024);
        expect(description).not.toContain("<");
        expect(description).not.toContain(">");
        if (frontmatter.compatibility !== undefined) {
          expect(typeof frontmatter.compatibility).toBe("string");
          if (typeof frontmatter.compatibility === "string") {
            expect(frontmatter.compatibility.length).toBeLessThanOrEqual(500);
          }
        }
      });

      test("keeps SKILL.md under 500 lines and avoids internal-repo leaks", () => {
        const lines = content.split(/\r?\n/).length;
        expect(lines).toBeLessThan(500);
        for (const file of files) {
          const text = readFileSync(join(skillDir, file), "utf8");
          for (const leak of internalLeaks) {
            expect(text).not.toContain(leak);
          }
          expect(bareSkillsPath.test(text)).toBe(false);
        }
      });

      test("links every reference file bidirectionally with no broken paths", () => {
        const refFiles = files.filter((file) => file.startsWith("references/"));
        const referenced = new Set([...content.matchAll(/references\/[a-z0-9-]+\.md/g)].map((match) => match[0]));
        for (const ref of referenced) {
          expect(existsSync(join(skillDir, ref))).toBe(true);
        }
        for (const file of refFiles) {
          expect(referenced.has(file)).toBe(true);
        }
      });
    });
  }
});
