import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { getLocale } from "$paraglide/runtime.js";
import DatePickerHarness from "../../../../test/date-picker-harness.svelte";

const firstOfMonth = () => {
  const today = new Date();
  const name = new Intl.DateTimeFormat(getLocale(), {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(today.getFullYear(), today.getMonth(), 1));
  return page.getByRole("button", { name, exact: true });
};

test("With popover", async () => {
  await render(DatePickerHarness, { variant: "popover" });

  const trigger = page.getByLabelText("Date of birth", { exact: true });
  await userEvent.click(trigger);
  await expect.element(page.getByRole("application")).toBeInTheDocument();

  await userEvent.click(firstOfMonth());
  await expect.element(page.getByRole("application")).not.toBeInTheDocument();
  await expect.element(trigger).not.toHaveTextContent("Select date");
});

test("With input", async () => {
  await render(DatePickerHarness, { variant: "input" });

  const input = page.getByLabelText("Subscription Date", { exact: true });
  await userEvent.fill(input, "July 21, 1999");
  await userEvent.keyboard("{Enter}");
  await expect.element(input).toHaveValue("July 21, 1999");

  await userEvent.click(page.getByRole("button", { name: "Select date", exact: true }));
  await expect
    .element(page.getByRole("button", { name: "Wednesday, July 21, 1999, selected", exact: true }))
    .toBeInTheDocument();
});

test("With date time", async () => {
  await render(DatePickerHarness, { variant: "datetime" });

  const time = page.getByLabelText("Time", { exact: true });
  const date = page.getByLabelText("Date", { exact: true });
  await expect.element(time).toBeDisabled();

  await userEvent.click(date);
  await expect.element(page.getByRole("application")).toBeInTheDocument();

  await userEvent.click(firstOfMonth());
  await expect.element(page.getByRole("application")).not.toBeInTheDocument();
  await expect.element(date).not.toHaveTextContent("Select date");
  await expect.element(time).toBeEnabled();

  await userEvent.fill(time, "10:30:01");
  await expect.element(time).toBeEnabled();
});
