import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import ConsentBanner from "./consent-banner.svelte";

const kinds = [
  { id: "analytics", label: "Analytics", body: "Counts visits." },
  { id: "marketing", label: "Marketing", body: "Shows offers." },
];

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("ConsentBanner", () => {
  test("moves focus to the first switch on Choose and back to Choose on Back", async () => {
    render(ConsentBanner, { kinds, labels: { choose: "Choose", back: "Back" } });
    const choose = await screen.findByRole("button", { name: "Choose" });
    choose.focus();
    await fireEvent.click(choose);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("switch", { name: "Analytics" })));

    const back = screen.getByRole("button", { name: "Back" });
    back.focus();
    await fireEvent.click(back);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Choose" })));
  });
});
