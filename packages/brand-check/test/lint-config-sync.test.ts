import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import basePreset from "../oxlint.js";
import typeAwarePreset from "../oxlint/type-aware.js";

const bunfigPath = resolve(import.meta.dir, "../../../bunfig.toml");

function readBunfigLint(): Record<string, unknown> {
  const parsed = Bun.TOML.parse(readFileSync(bunfigPath, "utf8"));
  if (typeof parsed !== "object" || parsed === null || !("lint" in parsed)) {
    throw new Error("bunfig.toml is missing [lint]");
  }
  const { lint } = parsed;
  if (typeof lint !== "object" || lint === null) {
    throw new Error("bunfig.toml [lint] must be a table");
  }
  return Object.fromEntries(Object.entries(lint));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

describe("bunfig.toml lint drift", () => {
  test("matches merged oxlint.js and oxlint/type-aware.js rules", () => {
    const lint = readBunfigLint();
    const expectedRules = {
      ...basePreset.rules,
      ...typeAwarePreset.rules,
    };
    expect(lint.rules).toEqual(expectedRules);
  });

  test("includes every override from oxlint.js", () => {
    const lint = readBunfigLint();
    const overrides = Array.isArray(lint.overrides) ? lint.overrides.filter(isRecord) : [];
    for (const expected of basePreset.overrides ?? []) {
      const match = overrides.find(
        (entry) =>
          JSON.stringify(entry.files) === JSON.stringify(expected.files) &&
          JSON.stringify(entry.rules) === JSON.stringify(expected.rules),
      );
      expect(match).toBeDefined();
    }
  });
});
