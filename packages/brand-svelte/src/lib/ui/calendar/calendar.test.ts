import { CalendarDate } from "@internationalized/date";
import { expect, test } from "bun:test";
import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import CalendarRoot from "./calendar.svelte";

test("when using the calendar navigation, should change months", async () => {
  render(CalendarRoot, {
    type: "single",
    placeholder: new CalendarDate(2000, 9, 1),
    class: "rounded-control border w-fit",
  });

  const heading = () => screen.getByText(/^[A-Za-z]+ 2000$/).textContent?.trim();
  const back = screen.getByRole("button", { name: "Go to previous month" });
  const next = screen.getByRole("button", { name: "Go to next month" });

  expect(screen.getByText(/^[A-Za-z]+ 2000$/)).toBeTruthy();
  const start = heading();

  const steps = 6;
  for (let i = 0; i < steps / 2; i++) {
    await fireEvent.click(back);
    await waitFor(() => expect(heading()).not.toBe(start));
  }

  for (let i = 0; i < steps; i++) {
    await fireEvent.click(next);
    if (i === steps / 2 - 1) {
      await waitFor(() => expect(heading()).toBe(start));
    } else {
      await waitFor(() => expect(heading()).not.toBe(start));
    }
  }
});
