import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import MessageHarness from "../../../../test/message-harness.svelte";

afterEach(cleanup);

test("Copy Action", async () => {
  render(MessageHarness, { variant: "copy" });

  const button = screen.getByRole("button", { name: "Copy message" });
  button.focus();
  await fireEvent.click(button);
  expect(document.activeElement).toBe(button);
});

test("Retry Action", async () => {
  render(MessageHarness, { variant: "retry" });

  const button = screen.getByRole("button", { name: "Retry message" });
  button.focus();
  await fireEvent.click(button);
  expect(document.activeElement).toBe(button);
});
