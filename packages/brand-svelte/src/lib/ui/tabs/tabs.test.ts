import { expect, test } from "bun:test";
import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import TabsHarness from "../../../../test/tabs-harness.svelte";

const TABS = ["Account", "Password"];

const tab = (name: string) => screen.getByRole("tab", { name });

test("should change the content when clicking a tab", async () => {
  render(TabsHarness);

  for (const name of TABS) {
    await fireEvent.click(tab(name));
    await waitFor(() => {
      expect(tab(name).getAttribute("aria-selected")).toBe("true");
      expect(screen.getByRole("tabpanel").innerHTML.length).toBeGreaterThan(0);

      for (const other of TABS.filter((otherName) => otherName !== name)) {
        expect(tab(other).getAttribute("aria-selected")).toBe("false");
      }
    });
  }
});
