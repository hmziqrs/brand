import { describe, expect, it } from "bun:test";
import { matchLocale, messageLocales, textDirection } from "../src/i18n/locale";

describe("textDirection", () => {
  it("runs right to left for every Arabic-script and RTL-script language", () => {
    for (const locale of [
      "ar",
      "ar_SA",
      "ur",
      "fa",
      "ps",
      "pa-Arab",
      "ks",
      "ku-Arab",
      "az-Arab",
      "kmr-Arab",
      "ky-Arab",
      "tk-Arab",
      "sam",
      "und-Arab",
      "und-Aran",
      "und-Hebr",
      "und-Syrc",
    ])
      expect(textDirection(locale)).toBe("rtl");
  });

  it("runs left to right for Latin, Han and unknown tags", () => {
    for (const locale of ["en", "zh", "ja", "tlh"]) expect(textDirection(locale)).toBe("ltr");
  });
});

describe("matchLocale", () => {
  it("matches within the same language and writing system", () => {
    expect(matchLocale(["ar-SA"], ["ar", "en"])).toBe("ar");
    expect(matchLocale(["zh-CN"], ["zh", "en"])).toBe("zh");
    expect(matchLocale(["zh-TW"], ["zh-CN", "en"])).toBeUndefined();
    expect(matchLocale(["zh-Hant"], ["zh-Hans", "en"])).toBeUndefined();
    expect(matchLocale(["sr-Latn"], ["sr-Cyrl", "en"])).toBeUndefined();
    expect(matchLocale(["pa-Arab"], ["pa-Guru", "en"])).toBeUndefined();
  });
});

describe("messageLocales", () => {
  it("normalizes underscore separators", () => {
    expect(messageLocales("ar_SA")).toEqual(["ar", "ar-Arab", "ar-SA"]);
    expect(messageLocales("zh_TW")).toEqual(["zh-Hant", "zh-TW"]);
  });
});
