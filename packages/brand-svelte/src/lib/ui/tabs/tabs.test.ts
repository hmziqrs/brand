import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import TabsHarness from "../../../../test/tabs-harness.svelte";

const TABS = ["Account", "Password"];

const tab = (name: string) => page.getByRole("tab", { name, exact: true });

test("should change the content when clicking a tab", async () => {
  await render(TabsHarness);

  for (const name of TABS) {
    await userEvent.click(tab(name));
    await expect.element(tab(name)).toHaveAttribute("aria-selected", "true");
    await expect.element(page.getByRole("tabpanel")).not.toBeEmptyDOMElement();

    for (const other of TABS.filter((otherName) => otherName !== name)) {
      await expect.element(tab(other)).toHaveAttribute("aria-selected", "false");
    }
  }
});
