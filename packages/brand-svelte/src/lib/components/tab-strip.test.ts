import type {} from "@vitest/browser/matchers";
import { describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import TabStripHarness from "../../../test/tab-strip-harness.svelte";

const cases = [
  { variant: "line", driver: "panel", role: "tab" },
  { variant: "line", driver: "route", role: "link" },
  { variant: "line", driver: "pressed", role: "button" },
  { variant: "segmented", driver: "panel", role: "tab" },
  { variant: "segmented", driver: "route", role: "link" },
  { variant: "segmented", driver: "pressed", role: "button" },
] as const;

describe("TabStrip item icons", () => {
  test.each(cases)("$variant $driver draws a decorative icon before the label", async ({ variant, driver, role }) => {
    await render(TabStripHarness, { variant, driver });

    for (const label of ["Inbox", "Sent"]) {
      const item = page.getByRole(role, { name: label, exact: true });
      await expect.element(item).toBeInTheDocument();

      const element = item.element();
      const icon = element.firstElementChild;
      expect(icon?.tagName.toLowerCase()).toBe("svg");
      expect(icon?.getAttribute("aria-hidden")).toBe("true");
      expect(element.textContent?.trim()).toBe(label);
    }
  });
});
