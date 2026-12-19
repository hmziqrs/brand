import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import QuestionnaireHarness from "../../../../test/questionnaire-harness.svelte";

afterEach(cleanup);

const fieldsetFor = (title: string): HTMLFieldSetElement => {
  const fieldset = [...document.querySelectorAll("fieldset")].find(
    (candidate) => candidate.querySelector('[data-slot="questionnaire-title"]')?.textContent?.trim() === title,
  );
  if (!fieldset) throw new Error(`the ${title} question is missing`);
  return fieldset;
};

const button = (name: string) => screen.getByRole("button", { name });

const isChecked = (element: HTMLElement) =>
  element instanceof HTMLInputElement ? element.checked : element.getAttribute("aria-checked") === "true";

test("Validate Navigate And Submit", async () => {
  render(QuestionnaireHarness);

  await fireEvent.click(button("Next"));
  await waitFor(() => expect(screen.getByRole("alert").textContent?.trim()).toBe("Choose an answer to continue."));

  const approachInput = screen.getByRole("textbox", { name: "Another approach" });
  await fireEvent.input(approachInput, { target: { value: "Keep the public API stable" } });
  await fireEvent.keyDown(approachInput, { key: "Enter" });
  await waitFor(() => expect(screen.queryByText("What should be checked before handoff?")).not.toBeNull());

  await fireEvent.click(screen.getByRole("checkbox", { name: "Tests" }));
  await fireEvent.click(screen.getByRole("checkbox", { name: "Visual review" }));

  await fireEvent.click(button("Previous"));
  expect((screen.getByRole("textbox", { name: "Another approach" }) as HTMLInputElement).value).toBe(
    "Keep the public API stable",
  );

  await fireEvent.click(button("Next"));
  expect(isChecked(screen.getByRole("checkbox", { name: "Tests" }))).toBe(true);
  expect(isChecked(screen.getByRole("checkbox", { name: "Visual review" }))).toBe(true);

  await fireEvent.click(button("Next"));
  await fireEvent.click(screen.getByRole("radio", { name: "Start now" }));
  await fireEvent.click(button("Save plan"));

  const expected = JSON.stringify({
    approach: "Keep the public API stable",
    checks: ["tests", "visual"],
    timing: "now",
  });
  await waitFor(() => expect(screen.queryByText(expected)).not.toBeNull());
});

test("Skip Optional Question", async () => {
  render(QuestionnaireHarness);

  const approach = fieldsetFor("How should we approach this change?");
  approach.focus();
  await fireEvent.keyDown(approach, { key: "a" });
  await waitFor(() =>
    expect(isChecked(screen.getByRole("radio", { name: /Make the smallest safe change/ }))).toBe(true),
  );

  await fireEvent.click(button("Next"));
  await fireEvent.click(button("Skip"));
  await waitFor(() => expect(screen.queryByText("When should work begin?")).not.toBeNull());

  await fireEvent.click(screen.getByRole("radio", { name: "Next development cycle" }));
  await fireEvent.click(button("Save plan"));

  const expected = JSON.stringify({ approach: "smallest", checks: [], timing: "cycle" });
  await waitFor(() => expect(screen.queryByText(expected)).not.toBeNull());
});
