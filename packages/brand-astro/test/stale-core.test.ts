import { describe, expect, test } from "bun:test";
import { staleCore } from "../integration/stale-core.ts";

describe("staleCore", () => {
  test("agrees with ensure-built source hash and stat stamps", () => {
    expect(staleCore({ fast: false })).toBeNull();
  });
});
