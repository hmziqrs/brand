import { arcs, hash, ringMoves, rng, type Arc, type RingMotion } from "./rings.ts";
import type { Color } from "../color.ts";

export type RingPalette = { primary: Color; line: Color; foreground: Color };

export type RingFrame = {
  ringRotate: number;
  dotRotate: number;
  dash: string;
  stroke: Color;
};

const linear = (x: number) => x;

const easeInOut = (() => {
  const cx = 3 * 0.42;
  const bx = 3 * (0.58 - 0.42) - cx;
  const ax = 1 - cx - bx;
  const cy = 0;
  const by = 3;
  const ay = 1 - cy - by;
  const at = (t: number) => ((ax * t + bx) * t + cx) * t;
  const yAt = (t: number) => ((ay * t + by) * t + cy) * t;
  const slope = (t: number) => 3 * ax * t * t + 2 * bx * t + cx;
  return (x: number) => {
    let t = x;
    for (let i = 0; i < 12 && Math.abs(at(t) - x) > 1e-9; i++) {
      const d = slope(t);
      if (Math.abs(d) < 1e-6) break;
      t -= (at(t) - x) / d;
    }
    if (t < 0 || t > 1) {
      let [lo, hi] = [0, 1];
      t = x;
      for (let i = 0; i < 32 && Math.abs(at(t) - x) > 1e-9; i++) {
        if (at(t) < x) lo = t;
        else hi = t;
        t = (lo + hi) / 2;
      }
    }
    return yAt(Math.min(1, Math.max(0, t)));
  };
})();

const lerp = (from: number, to: number, k: number) => from + (to - from) * k;

const mixColor = (from: Color, to: Color, k: number): Color => ({
  rgb: [lerp(from.rgb[0], to.rgb[0], k), lerp(from.rgb[1], to.rgb[1], k), lerp(from.rgb[2], to.rgb[2], k)],
  alpha: lerp(from.alpha, to.alpha, k),
});

function clock(t: number, duration: number, delay: number, speed: number) {
  const elapsed = t - delay * speed;
  if (elapsed <= 0) return { p: 0, iteration: 0 };
  const total = elapsed / (duration * speed);
  return { p: total % 1, iteration: Math.floor(total) };
}

type Props = { rotate?: number; dash?: [drawn: number, gap: number]; stroke?: Color };
type Stop = { at: number } & Props;

const read = (value: string | undefined, unit: string) => (value === undefined ? 0 : Number(value.replace(unit, "")));

const pair = (value: string | undefined): [number, number] => {
  const [drawn = 0, gap = 0] = (value ?? "0 0").split(" ").map(Number);
  return [drawn, gap];
};

function parseStopProps(declarations: string, vars: Record<string, string>, palette: RingPalette): Props {
  const props: Props = {};
  for (const decl of declarations.split(";")) {
    const [property, value] = decl.split(":");
    if (property === "rotate")
      props.rotate = value === "var(--step)" ? read(vars["--step"], "deg") : read(value, "deg");
    else if (property === "stroke" && value !== undefined) {
      const mix = value.match(/^color-mix\(in oklab,var\(--foreground\) ([\d.]+)%,transparent\)$/);
      if (value === "var(--line)") props.stroke = palette.line;
      else if (mix) props.stroke = { rgb: palette.foreground.rgb, alpha: Number(mix[1]) / 100 };
      else throw new Error(`Can't render the ripple stroke ${value}`);
    } else if (property !== undefined && value !== undefined)
      throw new Error(`Can't render the keyframes property ${property}`);
  }
  return props;
}

function generatedStops(css: string, name: string, vars: Record<string, string>, palette: RingPalette): Stop[] {
  const body = css.match(new RegExp(`@keyframes ${name}\\{((?:[^{}]|{[^{}]*})*)}`))?.[1];
  if (body === undefined) throw new Error(`No @keyframes ${name} in the movement CSS`);
  const stops: Stop[] = [];
  for (const [, selectors = "", declarations = ""] of body.matchAll(/([\d.,%]+)\{([^{}]*)\}/g)) {
    const props = parseStopProps(declarations, vars, palette);
    for (const at of selectors.split(",")) stops.push({ at: Number(at.replace("%", "")) / 100, ...props });
  }
  const one = stops.filter((stop, i) => stops.findLastIndex((s) => s.at === stop.at) === i);
  return one.sort((a, b) => a.at - b.at);
}

function atProgress(stops: Stop[], ease: (x: number) => number, q: number): Props {
  const last = stops.findLast((s) => s.at <= q) ?? stops[0];
  if (!last) return {};
  const next = stops.find((s) => s.at > q);
  if (!next) return last;
  const k = ease((q - last.at) / (next.at - last.at));
  const mix = <T>(from: T | undefined, to: T | undefined, both: (f: T, t: T) => T) =>
    from === undefined || to === undefined ? undefined : both(from, to);
  return {
    rotate: mix(last.rotate, next.rotate, (f, n) => lerp(f, n, k)),
    dash: mix(last.dash, next.dash, (f, n) => [lerp(f[0], n[0], k), lerp(f[1], n[1], k)]),
    stroke: mix(last.stroke, next.stroke, (f, n) => mixColor(f, n, k)),
  };
}

function animated(
  t: number,
  {
    stops,
    seconds,
    delay,
    ease,
    alternate,
    speed,
  }: { stops: Stop[]; seconds: number; delay: number; ease: (x: number) => number; alternate: boolean; speed: number },
): Props {
  const { p, iteration } = clock(t, seconds, delay, speed);
  return atProgress(stops, ease, alternate && iteration % 2 === 1 ? 1 - p : p);
}

export type RingPicture = {
  list: Arc[];
  viewBox: string;
  cx: number;
  cy: number;
  width: [faint: number, accent: number];
  dot: number;
};

export function heroPicture(seed: string): RingPicture {
  const random = rng(hash(seed) + 7);
  const accent = 3 + Math.floor(random() * 3);
  return {
    list: arcs(random, {
      cx: 440,
      cy: 225,
      radii: Array.from({ length: 11 }, (_, i) => 34 + i * 34),
      accent,
      accentGap: 0.52,
      gap: [0.06, 0.3],
    }),
    viewBox: "0 0 520 440",
    cx: 440,
    cy: 225,
    width: [1.25, 3],
    dot: 7,
  };
}

type Vars = Record<string, string>;
type Move = { kind: string; vars: Vars };
type Ticker = {
  t: number;
  seconds: (vars: Vars) => number;
  delayed: (vars: Vars) => number;
  generated: (vars: Vars) => Stop[];
};

function ringRotation(ring: Move | undefined, ticker: Ticker): number {
  if (!ring) return 0;
  if (ring.kind === "turn") {
    const stops: Stop[] = [
      { at: 0, rotate: 0 },
      { at: 1, rotate: read(ring.vars["--turn"], "deg") },
    ];
    return (
      animated(ticker.t, {
        stops,
        seconds: ticker.seconds(ring.vars),
        delay: 0,
        ease: linear,
        alternate: false,
        speed: 1,
      }).rotate ?? 0
    );
  }
  if (ring.kind === "dial") {
    return (
      animated(ticker.t, {
        stops: ticker.generated(ring.vars),
        seconds: ticker.seconds(ring.vars),
        delay: ticker.delayed(ring.vars),
        ease: easeInOut,
        alternate: false,
        speed: 1,
      }).rotate ?? 0
    );
  }
  return 0;
}

function circleFrame(circle: Move | undefined, ticker: Ticker): Partial<RingFrame> {
  if (!circle) return {};
  if (circle.kind === "breathe") {
    const vars = circle.vars;
    const dash = animated(ticker.t, {
      stops: [
        { at: 0, dash: pair(vars["--dash-from"]) },
        { at: 1, dash: pair(vars["--dash-to"]) },
      ],
      seconds: ticker.seconds(vars),
      delay: 0,
      ease: easeInOut,
      alternate: true,
      speed: 1,
    }).dash;
    if (!dash) return {};
    return { dash: `${dash[0].toFixed(2)} ${dash[1].toFixed(2)}` };
  }
  if (circle.kind === "ripple") {
    const stroke = animated(ticker.t, {
      stops: ticker.generated(circle.vars),
      seconds: ticker.seconds(circle.vars),
      delay: ticker.delayed(circle.vars),
      ease: easeInOut,
      alternate: false,
      speed: 1,
    }).stroke;
    if (stroke) return { stroke };
  }
  return {};
}

function dotRotation(dot: Move | undefined, ticker: Ticker): number {
  if (!dot) return 0;
  if (dot.kind === "turn") {
    const stops: Stop[] = [
      { at: 0, rotate: 0 },
      { at: 1, rotate: read(dot.vars["--turn"], "deg") },
    ];
    return (
      animated(ticker.t, {
        stops,
        seconds: ticker.seconds(dot.vars),
        delay: 0,
        ease: linear,
        alternate: false,
        speed: 1,
      }).rotate ?? 0
    );
  }
  if (dot.kind === "breathe-dot") {
    return (
      animated(ticker.t, {
        stops: [{ at: 0 }, { at: 1, rotate: read(dot.vars["--shift"], "deg") }],
        seconds: ticker.seconds(dot.vars),
        delay: 0,
        ease: easeInOut,
        alternate: true,
        speed: 1,
      }).rotate ?? 0
    );
  }
  return 0;
}

export function ringFrames(
  list: Arc[],
  motion: RingMotion,
  seed: string,
  palette: RingPalette,
  t: number,
): RingFrame[] {
  const { moves, css } = ringMoves(motion, list, seed);
  const seconds = (vars: Vars) => read(vars["--duration"], "s");
  const delayed = (vars: Vars) => (vars["--delay"] ? read(vars["--delay"], "s") : 0);
  const generated = (vars: Vars) => {
    const name = vars["--keyframes"];
    if (!name) throw new Error(`The movement names no keyframes to render`);
    return generatedStops(css, name, vars, palette);
  };
  const ticker: Ticker = { t, seconds, delayed, generated };
  return list.map((arc, i) => {
    const move = moves[i] ?? {};
    const frame: RingFrame = {
      ringRotate: ringRotation(move.ring, ticker),
      dotRotate: dotRotation(move.dot, ticker),
      dash: arc.dash,
      stroke: arc.accent ? palette.primary : palette.line,
      ...circleFrame(move.circle, ticker),
    };
    return frame;
  });
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const lcm = (a: number, b: number) => (a && b ? (a / gcd(a, b)) * b : 0);

function addCycle(ms: Set<number>, move: { vars: Record<string, string> } | undefined, alternate: boolean) {
  const seconds = move && read(move.vars["--duration"], "s");
  if (seconds) ms.add(Math.round(seconds * (alternate ? 2 : 1) * 1000));
}

function moveCycles(ms: Set<number>, move: { ring?: Move; circle?: Move; dot?: Move }) {
  const { ring, circle, dot } = move;
  if (ring && (ring.kind === "dial" || ring.kind === "turn")) addCycle(ms, ring, false);
  if (circle) addCycle(ms, circle, circle.kind === "breathe");
  if (dot) addCycle(ms, dot, dot.kind === "breathe-dot");
}

export function motionPeriod(list: Arc[], motion: RingMotion, seed: string, speed = 1): number | null {
  const { moves } = ringMoves(motion, list, seed);
  const ms = new Set<number>();
  for (const move of moves) moveCycles(ms, move);
  if (!ms.size) return null;
  return ([...ms].reduce(lcm) * speed) / 1000;
}
