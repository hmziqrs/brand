import { describe, expect, it } from "bun:test";
import type { TerminalLineData, TerminalLineProps } from "../src/props";

describe("props types", () => {
  it("exports the line type a TerminalLine takes", () => {
    const line: TerminalLineData = ["cmd", "bun add @hmziqrs/brand-core"];
    const props: TerminalLineProps = { line };
    expect(props.line).toBe(line);
  });
});
