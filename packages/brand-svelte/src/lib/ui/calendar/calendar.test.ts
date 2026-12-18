import type {} from "@vitest/browser/matchers";
import { CalendarDate } from "@internationalized/date";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import CalendarRoot from "./calendar.svelte";

test("when using the calendar navigation, should change months", async () => {
  await render(CalendarRoot, {
    type: "single",
    placeholder: new CalendarDate(2000, 9, 1),
    class: "rounded-control border w-fit",
  });

  const heading = () =>
    page
      .getByText(/^[A-Za-z]+ 2000$/)
      .element()
      .textContent?.trim();
  const back = page.getByRole("button", { name: "Go to previous month", exact: true });
  const next = page.getByRole("button", { name: "Go to next month", exact: true });

  await expect.element(page.getByText(/^[A-Za-z]+ 2000$/)).toBeInTheDocument();
  const start = heading();

  const steps = 6;
  for (let i = 0; i < steps / 2; i++) {
    await userEvent.click(back);
    await expect.poll(heading).not.toBe(start);
  }

  for (let i = 0; i < steps; i++) {
    await userEvent.click(next);
    if (i === steps / 2 - 1) {
      await expect.poll(heading).toBe(start);
    } else {
      await expect.poll(heading).not.toBe(start);
    }
  }
});
