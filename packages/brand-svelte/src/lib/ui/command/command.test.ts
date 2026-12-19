import { expect, test } from "bun:test";
import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import CommandHarness from "../../../../test/command-harness.svelte";

const input = () => screen.getByRole("combobox");
const options = () => screen.queryAllByRole("option").length;
const namedOptions = (name: RegExp) => screen.queryAllByRole("option", { name }).length;

test("Typing In Combobox", async () => {
  render(CommandHarness);

  await fireEvent.input(input(), { target: { value: "calen" } });
  await waitFor(() => expect(namedOptions(/calendar/i)).toBe(1));

  await fireEvent.input(input(), { target: { value: "se" } });
  await waitFor(() => expect(options()).toBeGreaterThan(1));
  await waitFor(() => expect(namedOptions(/search/i)).toBe(1));

  await fireEvent.input(input(), { target: { value: "story" } });
  await waitFor(() => expect(options()).toBe(0));
  expect(screen.getByText("No results found.")).toBeTruthy();

  await fireEvent.input(input(), { target: { value: "" } });
  await waitFor(() => expect(options()).toBeGreaterThanOrEqual(2));
});
