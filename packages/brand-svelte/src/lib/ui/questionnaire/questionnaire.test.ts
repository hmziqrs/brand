import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import QuestionnaireHarness from "../../../../test/questionnaire-harness.svelte";

const fieldsetFor = (title: string) => {
  const fieldset = [...document.querySelectorAll("fieldset")].find(
    (candidate) => candidate.querySelector('[data-slot="questionnaire-title"]')?.textContent?.trim() === title,
  );
  if (!fieldset) throw new Error(`the ${title} question is missing`);
  return page.elementLocator(fieldset);
};

const button = (name: string) => page.getByRole("button", { name, exact: true });

test("Validate Navigate And Submit", async () => {
  await render(QuestionnaireHarness);

  await userEvent.click(button("Next"));
  await expect.poll(() => page.getByRole("alert").element().textContent?.trim()).toBe("Choose an answer to continue.");

  const approachInput = page.getByRole("textbox", { name: "Another approach" });
  await userEvent.fill(approachInput, "Keep the public API stable");
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByText("What should be checked before handoff?")).toBeVisible();

  await userEvent.click(page.getByRole("checkbox", { name: "Tests", exact: true }));
  await userEvent.click(page.getByRole("checkbox", { name: "Visual review", exact: true }));

  await userEvent.click(button("Previous"));
  await expect.element(approachInput).toHaveValue("Keep the public API stable");

  await userEvent.click(button("Next"));
  await expect.element(page.getByRole("checkbox", { name: "Tests", exact: true })).toBeChecked();
  await expect.element(page.getByRole("checkbox", { name: "Visual review", exact: true })).toBeChecked();

  await userEvent.click(button("Next"));
  await userEvent.click(page.getByRole("radio", { name: "Start now", exact: true }));
  await userEvent.click(button("Save plan"));

  const expected = JSON.stringify({
    approach: "Keep the public API stable",
    checks: ["tests", "visual"],
    timing: "now",
  });
  await expect.element(page.getByText(expected, { exact: true })).toBeInTheDocument();
});

test("Skip Optional Question", async () => {
  await render(QuestionnaireHarness);

  const approach = fieldsetFor("How should we approach this change?");
  (approach.element() as HTMLElement).focus();
  await userEvent.keyboard("a");
  await expect.element(page.getByRole("radio", { name: /Make the smallest safe change/ })).toBeChecked();

  await userEvent.click(button("Next"));
  await userEvent.click(button("Skip"));
  await expect.element(page.getByText("When should work begin?")).toBeVisible();

  await userEvent.click(page.getByRole("radio", { name: "Next development cycle", exact: true }));
  await userEvent.click(button("Save plan"));

  const expected = JSON.stringify({ approach: "smallest", checks: [], timing: "cycle" });
  await expect.element(page.getByText(expected, { exact: true })).toBeInTheDocument();
});
