import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { getLocale } from "$paraglide/runtime.js";
import DatePickerHarness from "../../../../test/date-picker-harness.svelte";

afterEach(cleanup);

const firstOfMonth = () => {
  const today = new Date();
  const name = new Intl.DateTimeFormat(getLocale(), {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(today.getFullYear(), today.getMonth(), 1));
  return screen.getByRole("button", { name });
};

test("With popover", async () => {
  render(DatePickerHarness, { variant: "popover" });

  const trigger = screen.getByLabelText("Date of birth");
  await fireEvent.click(trigger);
  await waitFor(() => expect(screen.getByRole("application")).toBeTruthy());

  await fireEvent.click(firstOfMonth());
  await waitFor(() => expect(screen.queryByRole("application")).toBeNull());
  expect(trigger.textContent).not.toContain("Select date");
});

test("With input", async () => {
  render(DatePickerHarness, { variant: "input" });

  const input = screen.getByLabelText("Subscription Date") as HTMLInputElement;
  await fireEvent.input(input, { target: { value: "July 21, 1999" } });
  await fireEvent.keyDown(input, { key: "Enter" });
  expect(input.value).toBe("July 21, 1999");

  await fireEvent.click(screen.getByRole("button", { name: "Select date" }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Wednesday, July 21, 1999, selected" })).toBeTruthy());
});

test("With date time", async () => {
  render(DatePickerHarness, { variant: "datetime" });

  const time = screen.getByLabelText("Time") as HTMLInputElement;
  const date = screen.getByLabelText("Date");
  expect(time.disabled).toBe(true);

  await fireEvent.click(date);
  await waitFor(() => expect(screen.getByRole("application")).toBeTruthy());

  await fireEvent.click(firstOfMonth());
  await waitFor(() => expect(screen.queryByRole("application")).toBeNull());
  expect(date.textContent).not.toContain("Select date");
  expect(time.disabled).toBe(false);

  await fireEvent.input(time, { target: { value: "10:30:01" } });
  expect(time.disabled).toBe(false);
});
