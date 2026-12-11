import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";
import { color, readTheme, toHex } from "../src/color";
import { heroPicture, motionPeriod, ringFrames, type RingPalette } from "../src/motion/frame";
import { ringMoves, ringPresets } from "../src/motion/rings";

const must = <T>(value: T | null | undefined): T => {
  if (value == null) throw new Error("Missing test value");
  return value;
};

const themeCss = ["../palette.css", "../system.css"]
  .map((file) => readFileSync(fileURLToPath(new URL(file, import.meta.url)), "utf8"))
  .join("\n");
const theme = readTheme(themeCss);
const palette: RingPalette = {
  primary: color(theme.dark, "primary"),
  line: color(theme.dark, "line"),
  foreground: color(theme.dark, "foreground"),
};

const picture = heroPicture("hmziq");
const fps = 30;

const seconds = (value: string) => Number(value.replace("s", ""));

describe("ringFrames", () => {
  it("keeps the picture and its colors from the theme", () => {
    expect(picture.list).toHaveLength(11);
    expect(picture.list.findIndex((a) => a.accent)).toBeGreaterThanOrEqual(3);
    expect(picture.list.findIndex((a) => a.accent)).toBeLessThanOrEqual(5);
    const still = ringFrames(picture.list, {}, "hmziq", palette, 1234);
    expect(still.map((f) => f.ringRotate)).toEqual(picture.list.map(() => 0));
    const firstStill = must(still[0]);
    expect(toHex(firstStill.stroke.rgb)).toBe(toHex(palette.line.rgb));
    expect(firstStill.stroke.alpha).toBeCloseTo(0.22, 5);
    expect(must(still[picture.list.findIndex((a) => a.accent)]).stroke).toEqual(palette.primary);
  });

  it("renders the same frame directly, in sequence, and after seeking backward", () => {
    for (const [name, motion] of Object.entries(ringPresets)) {
      const times = [...Array.from({ length: 8 * fps }, (_, i) => i / fps), 200.37, 1199.93];
      const direct = new Map(times.map((t) => [t, ringFrames(picture.list, motion, "hmziq", palette, t)]));
      const forward = times.map((t) => ringFrames(picture.list, motion, "hmziq", palette, t));
      const backward = [...times].reverse().map((t) => ringFrames(picture.list, motion, "hmziq", palette, t));
      const shuffledTimes = [...times].sort(() => Math.random() - 0.5);
      const shuffled = shuffledTimes.map((t) => ringFrames(picture.list, motion, "hmziq", palette, t));
      expect(forward, `${name} in sequence`).toEqual(times.map((t) => direct.get(t)));
      expect(backward, `${name} after seeking back`).toEqual([...times].reverse().map((t) => direct.get(t)));
      expect(shuffled, `${name} in any order`).toEqual(shuffledTimes.map((t) => direct.get(t)));
    }
  });

  it("moves, so the passes above had something to catch", () => {
    expect(ringFrames(picture.list, ringPresets["ripple-turn"], "hmziq", palette, 0)).not.toEqual(
      ringFrames(picture.list, ringPresets["ripple-turn"], "hmziq", palette, 1),
    );
    expect(ringFrames(picture.list, ringPresets.still, "hmziq", palette, 0)).toEqual(
      ringFrames(picture.list, ringPresets.still, "hmziq", palette, 5),
    );
  });

  it("turns a full circle in the seconds rings-turn says, linearly", () => {
    const motion = { brand: { kind: "turn" as const, seconds: 120 } };
    const accent = picture.list.findIndex((a) => a.accent);
    const at = (t: number) => must(ringFrames(picture.list, motion, "hmziq", palette, t)[accent]).ringRotate;
    expect(at(0)).toBe(0);
    expect(at(30)).toBeCloseTo(90, 6);
    expect(at(60)).toBeCloseTo(180, 6);
    expect(at(45)).toBeCloseTo(135, 6);
    expect(at(120)).toBeCloseTo(0, 6);
  });

  it("breathes the arc longer and back, with its dot riding the end", () => {
    const motion = { brand: { kind: "breathe" as const, seconds: 8, grow: 0.08 } };
    const accent = picture.list.findIndex((a) => a.accent);
    const arc = must(picture.list[accent]);
    const { moves } = ringMoves(motion, picture.list, "hmziq");
    const accentMove = must(moves[accent]);
    const vars = must(accentMove.circle).vars;
    const [drawn = 0, gap = 0] = arc.dash.split(" ").map(Number);
    const c = 2 * Math.PI * arc.r;
    const at = (t: number) => must(ringFrames(picture.list, motion, "hmziq", palette, t)[accent]);
    expect(seconds(must(vars["--duration"]))).toBe(8);
    expect(at(0).dash).toBe(`${drawn.toFixed(2)} ${gap.toFixed(2)}`);
    expect(at(8).dash).toBe(vars["--dash-to"]);
    expect(Number(at(4).dash.split(" ")[0])).toBeCloseTo(drawn + (c * 0.08) / 2, 1);
    expect(at(16).dash).toBe(`${drawn.toFixed(2)} ${gap.toFixed(2)}`);
    expect(at(8).dotRotate).toBeCloseTo(Number(must(must(accentMove.dot).vars["--shift"]).replace("deg", "")), 6);
    expect(at(0).dotRotate).toBe(0);
  });

  it("ripples each faint ring up to the strength and back, on its delay", () => {
    const motion = { gray: { kind: "ripple" as const, every: 10, cross: 1.5, glow: 1.6, strength: 0.5 } };
    const accent = picture.list.findIndex((a) => a.accent);
    const innermost = 0 === accent ? 1 : 0;
    const { moves } = ringMoves(motion, picture.list, "hmziq");
    expect(seconds(must(must(must(moves[innermost]).circle).vars["--delay"]))).toBe(0);
    const alpha = (t: number, ring = innermost) =>
      must(ringFrames(picture.list, motion, "hmziq", palette, t)[ring]).stroke.alpha;
    const rgb = (t: number) => toHex(must(ringFrames(picture.list, motion, "hmziq", palette, t)[innermost]).stroke.rgb);
    expect(alpha(0)).toBeCloseTo(0.22, 5);
    expect(alpha(0.8)).toBeCloseTo(0.5, 5);
    expect(alpha(1.6)).toBeCloseTo(0.22, 5);
    expect(alpha(5)).toBeCloseTo(0.22, 5);
    expect(rgb(0.8)).toBe(toHex(palette.foreground.rgb));
  });

  it("dials a step, holds it half a cycle, and steps back", () => {
    const motion = { gray: { kind: "dial" as const, rings: 4, step: 24, seconds: 5 } };
    const { moves } = ringMoves(motion, picture.list, "hmziq");
    const picked = moves.findIndex((m) => m.ring?.kind === "dial");
    expect(picked).toBeGreaterThanOrEqual(0);
    const vars = must(must(moves[picked]).ring).vars;
    const delay = seconds(must(vars["--delay"]));
    const step = Number(must(vars["--step"]).replace("deg", ""));
    expect(Math.abs(step)).toBeGreaterThanOrEqual(18);
    expect(Math.abs(step)).toBeLessThanOrEqual(30);
    const at = (t: number) => must(ringFrames(picture.list, motion, "hmziq", palette, t)[picked]).ringRotate;
    expect(at(delay)).toBe(0);
    expect(at(delay + 1)).not.toBe(0);
    expect(Math.abs(at(delay + 1))).toBeLessThan(Math.abs(step));
    expect(at(delay + 2)).toBeCloseTo(step, 6);
    expect(at(delay + 20)).toBeCloseTo(step, 6);
    expect(at(delay + 22)).toBeCloseTo(0, 6);
  });
});

describe("motionPeriod", () => {
  const list = heroPicture("blog").list;
  it("is null when nothing moves", () => {
    expect(motionPeriod(list, {}, "blog")).toBeNull();
    expect(motionPeriod(list, ringPresets.still, "blog")).toBeNull();
  });

  it("is one cycle of a turn, two of a breath (there and back)", () => {
    expect(motionPeriod(list, { brand: { kind: "turn", seconds: 6 } }, "blog")).toBe(6);
    expect(motionPeriod(list, { brand: { kind: "breathe", seconds: 4 } }, "blog")).toBe(8);
    expect(motionPeriod(list, { gray: { kind: "ripple", every: 3 } }, "blog")).toBe(3);
    expect(motionPeriod(list, { gray: { kind: "dial", rings: 4, seconds: 5 } }, "blog")).toBe(40);
  });

  it("joins the parts that move together into one common multiple", () => {
    expect(
      motionPeriod(list, { brand: { kind: "turn", seconds: 6 }, gray: { kind: "ripple", every: 3 } }, "blog"),
    ).toBe(6);
    expect(
      motionPeriod(list, { brand: { kind: "turn", seconds: 120 }, gray: { kind: "turn", seconds: 170 } }, "blog"),
    ).toBe(2040);
  });

  it("makes a seam: the period ends where it began, one frame earlier doesn't", () => {
    const motion = {
      brand: { kind: "turn" as const, seconds: 6 },
      gray: { kind: "ripple" as const, every: 3, cross: 1.2 },
    };
    const period = must(motionPeriod(list, motion, "blog"));
    expect(period).toBe(6);
    expect(ringFrames(list, motion, "blog", palette, period)).toEqual(ringFrames(list, motion, "blog", palette, 0));
    expect(ringFrames(list, motion, "blog", palette, period - 1 / fps)).not.toEqual(
      ringFrames(list, motion, "blog", palette, 0),
    );
  });
});
