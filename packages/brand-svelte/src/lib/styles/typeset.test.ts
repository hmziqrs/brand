import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import "./typeset.css";
import TypesetChat from "./typeset-chat.svelte";
import TypesetStreaming from "./typeset-streaming.svelte";

const STREAMED_RESPONSE =
  "New text arrives a few characters at a time while the completed paragraph above stays visually stable.";

function presentationOf(element: Element) {
  const style = window.getComputedStyle(element);
  const bounds = element.getBoundingClientRect();
  return JSON.stringify({
    backgroundColor: style.backgroundColor,
    borderBlockEnd: style.borderBlockEnd,
    borderBlockStart: style.borderBlockStart,
    color: style.color,
    fontFamily: style.fontFamily,
    fontSize: style.fontSize,
    fontWeight: style.fontWeight,
    height: bounds.height,
    letterSpacing: style.letterSpacing,
    lineHeight: style.lineHeight,
    marginBlockEnd: style.marginBlockEnd,
    marginBlockStart: style.marginBlockStart,
    paddingBlockEnd: style.paddingBlockEnd,
    paddingBlockStart: style.paddingBlockStart,
    width: bounds.width,
  });
}

test("should preserve existing content when appending response", async () => {
  await render(TypesetChat);

  const existing = page.getByTestId("existing-block").element();
  existing.getBoundingClientRect();
  await document.fonts.ready;
  const presentation = presentationOf(existing);

  await userEvent.click(page.getByRole("button", { name: "Continue response", exact: true }));
  await expect.element(page.getByText(/This paragraph arrived later/)).toBeInTheDocument();

  expect(presentationOf(existing)).toBe(presentation);
});

test("should restart streaming when replayed", async () => {
  await render(TypesetStreaming, { intervalMs: 1, startDelay: 50 });

  const streamedText = () => page.getByTestId("streamed-text").element().textContent?.trim();
  await expect.poll(streamedText, { timeout: 10000 }).toBe(STREAMED_RESPONSE);

  await userEvent.click(page.getByRole("button", { name: "Replay stream", exact: true }));

  await expect
    .poll(() => page.getByTestId("streamed-text").element().textContent?.includes("▍"), { timeout: 10000 })
    .toBe(true);
  await expect.poll(streamedText, { timeout: 10000 }).toBe(STREAMED_RESPONSE);
}, 30000);
