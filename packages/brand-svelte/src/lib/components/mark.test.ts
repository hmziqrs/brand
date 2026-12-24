import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/svelte";
import Mark from "./mark.svelte";

afterEach(cleanup);

const styleOf = (size: number) => {
  const { container } = render(Mark, { symbol: "Fx", material: "copper-sweep", size });
  return container.querySelector("[data-slot='mark']")?.getAttribute("style") ?? "";
};

describe("Mark", () => {
  test("wears the 480px texture when small and the 960px one when large", () => {
    expect(styleOf(24)).toContain("copper-sweep-480.webp");
    expect(styleOf(24)).not.toContain("copper-sweep-960.webp");
    expect(styleOf(120)).toContain("copper-sweep-960.webp");
  });
});
