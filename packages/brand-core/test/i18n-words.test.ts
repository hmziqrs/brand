import { describe, expect, it } from "bun:test";
import { KIND_ORDER } from "../src/changelog";
import { changeKindLabel, kitWord, moreFromLabel } from "../src/i18n/words";

describe("changeKindLabel", () => {
  it("translates every kind the kit orders", () => {
    for (const kind of KIND_ORDER) {
      expect(changeKindLabel(kind, "en")).toBe(kind);
      expect(changeKindLabel(kind, "ar")).not.toBe(kind);
      expect(changeKindLabel(kind, "zh")).not.toBe(kind);
    }
  });

  it("keeps the changelog's own words for any other kind", () => {
    expect(changeKindLabel("Docs", "ar")).toBe("Docs");
    expect(changeKindLabel("constructor", "ar")).toBe("constructor");
  });
});

describe("kitWord", () => {
  it("falls back to English for a locale the kit does not translate", () => {
    expect(kitWord("table", "ur")).toBe("Table");
    expect(kitWord("table")).toBe("Table");
    expect(kitWord("table", "zh")).toBe("表格");
  });
});

it("moreFromLabel keeps the site name as written", () => {
  expect(moreFromLabel("$& Co", "en")).toBe("More from $& Co");
  expect(moreFromLabel("hmziq", "zh")).toBe("hmziq 的更多内容");
});
