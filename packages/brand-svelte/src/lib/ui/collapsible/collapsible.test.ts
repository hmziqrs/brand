import { expect, test } from "bun:test";
import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import CollapsibleHarness from "../../../../test/collapsible-harness.svelte";

const CONTENT_TEXT = "Yes. Free to use for personal and commercial projects. No attribution required.";
const trigger = () => screen.getByRole("button", { name: "Can I use this in my project?" });
const content = () => screen.getByText(CONTENT_TEXT);

test("when collapsable trigger is clicked, should show content", async () => {
  render(CollapsibleHarness);

  await fireEvent.click(trigger());
  await waitFor(() => expect(content().hidden).toBe(false));

  await fireEvent.click(trigger());
  await waitFor(() => expect(content().hidden).toBe(true));
});
