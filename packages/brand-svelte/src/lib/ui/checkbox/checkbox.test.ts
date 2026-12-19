import { expect, test } from "bun:test";
import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import CheckboxHarness from "../../../../test/checkbox-harness.svelte";

const terms = () => screen.getByRole("checkbox", { name: "Accept terms and conditions" });

test("when the checkbox is clicked, should toggle between checked and not checked", async () => {
  render(CheckboxHarness);

  await fireEvent.click(terms());
  await waitFor(() => expect(terms().getAttribute("aria-checked")).toBe("true"));

  await fireEvent.click(terms());
  await waitFor(() => expect(terms().getAttribute("aria-checked")).toBe("false"));

  await fireEvent.click(terms());
  await waitFor(() => expect(terms().getAttribute("aria-checked")).toBe("true"));
});
