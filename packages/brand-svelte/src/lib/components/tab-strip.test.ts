import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render, screen } from "@testing-library/svelte";
import TabStripHarness from "../../../test/tab-strip-harness.svelte";

afterEach(cleanup);

const cases = [
  { variant: "line", driver: "panel", role: "tab" },
  { variant: "line", driver: "route", role: "link" },
  { variant: "line", driver: "pressed", role: "button" },
  { variant: "segmented", driver: "panel", role: "tab" },
  { variant: "segmented", driver: "route", role: "link" },
  { variant: "segmented", driver: "pressed", role: "button" },
] as const;

describe("TabStrip item icons", () => {
  test.each(cases)("$variant $driver draws a decorative icon before the label", ({ variant, driver, role }) => {
    render(TabStripHarness, { variant, driver });

    for (const label of ["Inbox", "Sent"]) {
      const element = screen.getByRole(role, { name: label });
      expect(document.body.contains(element)).toBe(true);

      const icon = element.firstElementChild;
      expect(icon?.tagName.toLowerCase()).toBe("svg");
      expect(icon?.getAttribute("aria-hidden")).toBe("true");
      expect(element.textContent?.trim()).toBe(label);
    }
  });
});
