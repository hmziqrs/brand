import { describe, expect, it } from "bun:test";
import { textDirection } from "../src/i18n/locale";

describe("textDirection", () => {
  it("runs right to left for every Arabic-script language", () => {
    for (const locale of ["ar", "ur", "fa", "ps", "pa-Arab", "ks"]) expect(textDirection(locale)).toBe("rtl");
  });

  it("runs left to right for Latin, Han and unknown tags", () => {
    for (const locale of ["en", "zh", "ja", "tlh"]) expect(textDirection(locale)).toBe("ltr");
  });
});
