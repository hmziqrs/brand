import { describe, expect, it } from "bun:test";
import { CREDIT_LABEL, CREDIT_REQUIRED_WORD, localizedCreditLabel, resolveCredit } from "../src/credit";

describe("localizedCreditLabel", () => {
  const standard = { label: CREDIT_LABEL };

  it("translates the kit's own line and keeps the kit's name in it", () => {
    const lines = ["ar", "zh"].map((locale) => localizedCreditLabel(standard, locale));
    expect(new Set([CREDIT_LABEL, ...lines]).size).toBe(3);
    for (const line of lines) expect(line).toContain(CREDIT_REQUIRED_WORD);
  });

  it("keeps the English line for English, unknown and missing locales", () => {
    for (const locale of ["en", "fr", "constructor", undefined])
      expect(localizedCreditLabel(standard, locale)).toBe(CREDIT_LABEL);
  });

  it("leaves a site's own label alone", () => {
    const own = resolveCredit({ label: "Made with the hmziq kit" });
    expect(own && localizedCreditLabel(own, "ar")).toBe("Made with the hmziq kit");
  });
});
