import { describe, expect, test } from "bun:test";
import { messageLocales as coreLocales, textDirection } from "../../brand-core/src/i18n/locale.ts";
import { messageLocales } from "../src/i18n.ts";

describe("messageLocales", () => {
  test("shares messages only within one language and writing system", () => {
    expect(messageLocales("zh-CN")).toEqual(["zh", "zh-Hans", "zh-CN"]);
    expect(messageLocales("zh-TW")).toEqual(["zh-Hant", "zh-TW"]);
    expect(messageLocales("ar-SA")).toEqual(["ar", "ar-Arab", "ar-SA"]);
    expect(messageLocales("sr-Latn")).toEqual(["sr-Latn"]);
  });

  test("matches the rule the message plugin uses", () => {
    for (const tag of ["en", "zh-CN", "zh-TW", "zh-Hant-HK", "ar-EG", "ur-PK", "pa-PK", "pt-BR", "not a tag"])
      expect(messageLocales(tag)).toEqual(coreLocales(tag));
  });
});

const LETTERS = [..."abcdefghijklmnopqrstuvwxyz"];

function knownScripts(): string[] {
  const names = new Intl.DisplayNames(["en"], { type: "script", fallback: "none" });
  const pairs = LETTERS.flatMap((first) => LETTERS.map((second) => first + second));
  return pairs
    .flatMap((head) => pairs.map((tail) => head.charAt(0).toUpperCase() + head.charAt(1) + tail))
    .filter((script) => names.of(script));
}

function platformDirection(tag: string): string | undefined {
  const locale = new Intl.Locale(tag) as Intl.Locale & { getTextInfo?: () => { direction?: string } };
  return locale.getTextInfo?.().direction;
}

describe("textDirection fallback", () => {
  test("never reports ltr for any script the platform marks rtl", () => {
    for (const script of knownScripts()) {
      const tag = `und-${script}`;
      if (platformDirection(tag) === "rtl") expect([script, textDirection(tag)]).toEqual([script, "rtl"]);
    }
  }, 15_000);
});
