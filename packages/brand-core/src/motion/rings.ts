export function hash(text: string) {
  let h = 2166136261;
  for (const c of text) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function rng(seed: number) {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Arc = {
  r: number;
  dash: string;
  rotate: number;
  accent: boolean;
  end?: [number, number];
};

const f2 = (n: number) => n.toFixed(2);

export function arcs(
  random: () => number,
  {
    cx,
    cy,
    radii,
    accent,
    accentGap,
    gap: [min, range],
  }: {
    cx: number;
    cy: number;
    radii: number[];
    accent: number;
    accentGap: number;
    gap: [min: number, range: number];
  },
): Arc[] {
  return radii.map((r, i) => {
    const c = 2 * Math.PI * r;
    const isAccent = i === accent;
    const gap = c * (isAccent ? accentGap : min + random() * range);
    const rotate = random() * 360;
    const arc: Arc = { r, dash: `${f2(c - gap)} ${f2(gap)}`, rotate: Number(f2(rotate)), accent: isAccent };
    if (isAccent) {
      const a = (rotate * Math.PI) / 180 + (c - gap) / r;
      arc.end = [Number(f2(cx + r * Math.cos(a))), Number(f2(cy + r * Math.sin(a)))];
    }
    return arc;
  });
}

export type BrandMotion = {
  kind: "still" | "turn" | "breathe" | "orbit";
  seconds?: number;
  reverse?: boolean;
  grow?: number;
};

export type OrangeMotion = BrandMotion;

export type GrayMotion = {
  kind: "still" | "ripple" | "dial" | "turn";
  every?: number;
  cross?: number;
  glow?: number;
  strength?: number;
  inward?: boolean;
  rings?: number;
  step?: number;
  seconds?: number;
  reverse?: boolean;
};

export type RingMotion = { brand?: BrandMotion; orange?: BrandMotion; gray?: GrayMotion };

const brandDefaults = {
  turn: { seconds: 120, reverse: false },
  breathe: { seconds: 8, grow: 0.08 },
  orbit: { seconds: 40, reverse: false },
} as const;

export const motionDefaults = {
  brand: brandDefaults,
  orange: brandDefaults,
  gray: {
    ripple: { every: 10, cross: 1.5, glow: 1.6, strength: 0.5, inward: false },
    dial: { rings: 4, step: 24, seconds: 5 },
    turn: { seconds: 170, reverse: true },
  },
} as const;

export const ringPresets = {
  still: {},
  "ripple-turn": { brand: { kind: "turn" }, gray: { kind: "ripple" } },
  turn: { brand: { kind: "turn" } },
  breathe: { brand: { kind: "breathe" } },
  orbit: { brand: { kind: "orbit" } },
  pair: { brand: { kind: "turn" }, gray: { kind: "turn" } },
  dial: { gray: { kind: "dial" } },
  ripple: { gray: { kind: "ripple" } },
} satisfies Record<string, RingMotion>;
export type RingPreset = keyof typeof ringPresets;

export type Move = { kind: string; vars: Record<string, string> };
export type RingMove = { ring?: Move; circle?: Move; dot?: Move };

const pct = (n: number) => `${(Math.min(1, Math.max(0, n)) * 100).toFixed(2)}%`;
const sec = (n: number) => `${n.toFixed(2)}s`;

function applyBrand(moves: RingMove[], motion: RingMotion, list: Arc[], accent: number) {
  const brand = motion.brand ?? motion.orange;
  const target = moves[accent];
  const a = list[accent];
  if (!brand || brand.kind === "still" || !target || !a) return;
  if (brand.kind === "turn" || brand.kind === "orbit") {
    const o = { ...motionDefaults.brand[brand.kind], ...brand };
    const part = { kind: "turn", vars: { "--duration": sec(o.seconds), "--turn": o.reverse ? "-360deg" : "360deg" } };
    if (brand.kind === "turn") target.ring = part;
    else target.dot = part;
    return;
  }
  const o = { ...motionDefaults.brand.breathe, ...brand };
  const c = 2 * Math.PI * a.r;
  const drawn = Number(a.dash.split(" ")[0]);
  const longer = Math.min(c * 0.98, drawn + c * o.grow);
  const turn = ((longer - drawn) / c) * 360;
  target.circle = {
    kind: "breathe",
    vars: {
      "--duration": sec(o.seconds),
      "--dash-from": `${f2(drawn)} ${f2(c - drawn)}`,
      "--dash-to": `${f2(longer)} ${f2(c - longer)}`,
    },
  };
  target.dot = { kind: "breathe-dot", vars: { "--duration": sec(o.seconds), "--shift": `${turn.toFixed(2)}deg` } };
}

function applyRipple(moves: RingMove[], css: string[], gray: GrayMotion, faint: number[]) {
  const g = { ...motionDefaults.gray.ripple, ...gray };
  const every = Math.max(g.every, 0.5);
  const glow = Math.min(g.glow, every * 0.9);
  const name = `rings-ripple-${hash(`${every}|${glow}|${g.strength}`).toString(36)}`;
  css.push(
    `@keyframes ${name}{0%,${pct(glow / every)},100%{stroke:var(--line)}${pct(glow / 2 / every)}{stroke:color-mix(in oklab,var(--foreground) ${pct(g.strength)},transparent)}}`,
  );
  const order = g.inward ? [...faint].reverse() : faint;
  const gap = order.length > 1 ? g.cross / (order.length - 1) : 0;
  order.forEach((i, n) => {
    const target = moves[i];
    if (target)
      target.circle = {
        kind: "ripple",
        vars: { "--keyframes": name, "--duration": sec(every), "--delay": sec(n * gap) },
      };
  });
}

function applyDial(moves: RingMove[], css: string[], gray: GrayMotion, faint: number[], random: () => number) {
  const g = { ...motionDefaults.gray.dial, ...gray };
  const count = Math.max(1, Math.min(faint.length, Math.round(g.rings)));
  const cycle = count * g.seconds * 2;
  const moving = Math.min(2, g.seconds * 0.6) / cycle;
  const back = 0.5 + moving;
  const wrap = 1 - ((count - 1) * g.seconds) / cycle;
  const named = new Set<string>();
  const rule = (land: number) => {
    const name = `rings-dial-${hash(`${count}|${g.seconds}|${land}`).toString(36)}`;
    if (!named.has(name)) {
      named.add(name);
      css.push(
        `@keyframes ${name}{0%{rotate:0deg}${pct(moving)},${pct(land - moving)}{rotate:var(--step)}${pct(land)},100%{rotate:0deg}}`,
      );
    }
    return name;
  };
  const picked = faint
    .map((i) => ({ i, k: random() }))
    .sort((x, y) => x.k - y.k)
    .slice(0, count)
    .map((item) => item.i)
    .sort((x, y) => x - y);
  picked.forEach((i, n) => {
    const target = moves[i];
    if (!target) return;
    const step = g.step * (0.75 + random() * 0.5) * (random() < 0.5 ? -1 : 1);
    target.ring = {
      kind: "dial",
      vars: {
        "--keyframes": rule(n === count - 1 ? wrap : back),
        "--duration": sec(cycle),
        "--delay": sec(n * g.seconds),
        "--step": `${step.toFixed(1)}deg`,
      },
    };
  });
}

type GrayInput = {
  moves: RingMove[];
  css: string[];
  motion: RingMotion;
  list: Arc[];
  accent: number;
  faint: number[];
  random: () => number;
};

function applyGray({ moves, css, motion, list, accent, faint, random }: GrayInput) {
  const gray = motion.gray;
  if (!gray || gray.kind === "still") return;
  if (gray.kind === "ripple") {
    applyRipple(moves, css, gray, faint);
    return;
  }
  if (gray.kind === "dial") {
    applyDial(moves, css, gray, faint, random);
    return;
  }
  const g = { ...motionDefaults.gray.turn, ...gray };
  const other = Math.min(list.length - 2, accent + 2 + Math.floor(random() * 3));
  const target = moves[other];
  if (target)
    target.ring = { kind: "turn", vars: { "--duration": sec(g.seconds), "--turn": g.reverse ? "-360deg" : "360deg" } };
}

export function ringMoves(motion: RingMotion, list: Arc[], seed: string): { moves: RingMove[]; css: string } {
  const moves: RingMove[] = list.map(() => ({}));
  const accent = list.findIndex((a) => a.accent);
  const random = rng(hash(seed) + 41);
  const faint = list.map((_, i) => i).filter((i) => i !== accent);
  const css: string[] = [];
  applyBrand(moves, motion, list, accent);
  applyGray({ moves, css, motion, list, accent, faint, random });
  return { moves, css: css.join("") };
}

export type RingPlacement = "hero" | "corner" | "band";

export type RingSpec = {
  list: Arc[];
  cx: number;
  cy: number;
  viewBox: string;
  width: [line: number, accent: number];
  dot: number;
  decorative: boolean;
  moves: RingMove[];
  css: string;
  center?: Record<string, string>;
};

export type RingSpecInput = {
  placement?: RingPlacement;
  seed?: string;
  quiet?: boolean;
  motion?: RingPreset | RingMotion;
  thin?: boolean;
  tall?: boolean;
  speed?: number;
};

function heroRingSpec({
  seed = "brand",
  motion = "still",
  thin = false,
  tall = false,
  speed = 1,
}: RingSpecInput): RingSpec {
  const random = rng(hash(seed) + 7);
  const accent = 3 + Math.floor(random() * 3);
  const list = arcs(random, {
    cx: 440,
    cy: 225,
    radii: Array.from({ length: 11 }, (_, i) => 34 + i * 34),
    accent,
    accentGap: 0.52,
    gap: [0.06, 0.3],
  });
  const resolved = typeof motion === "string" ? ringPresets[motion] : motion;
  const { moves, css } = ringMoves(resolved, list, seed);
  return {
    list,
    cx: 440,
    cy: 225,
    viewBox: tall ? "0 -151 520 752" : "0 0 520 440",
    width: thin ? [1.25, 1.25] : [1.25, 3],
    dot: thin ? 5 : 7,
    decorative: false,
    moves,
    css,
    center: { "--cx": "440px", "--cy": tall ? "376px" : "225px", "--ring-speed": `${speed}` },
  };
}

function cornerRingSpec(seed = "brand", quiet = false): RingSpec {
  const random = rng(hash(seed) + (quiet ? 29 : 23));
  const list = quiet
    ? arcs(random, {
        cx: 100,
        cy: 0,
        radii: Array.from({ length: 8 }, (_, i) => 12 + i * 12),
        accent: 2 + (hash(seed) % 3),
        accentGap: 0.5,
        gap: [0.1, 0.3],
      }).map((a) => ({ ...a, end: undefined }))
    : arcs(random, {
        cx: 100,
        cy: 0,
        radii: Array.from({ length: 9 }, (_, i) => 11 + i * 11),
        accent: 3 + (hash(seed) % 3),
        accentGap: 0.5,
        gap: [0.1, 0.3],
      });
  return {
    list,
    cx: 100,
    cy: 0,
    viewBox: "0 0 100 100",
    width: quiet ? [0.5, 0.75] : [0.5, 1],
    dot: 1.8,
    decorative: true,
    moves: [],
    css: "",
  };
}

function bandRingSpec(): RingSpec {
  const list: Arc[] = Array.from({ length: 8 }, (_, i) => {
    const r = 60 + i * 44;
    const c = 2 * Math.PI * r;
    const gap = c * (i === 3 ? 0.6 : 0.2);
    return {
      r,
      dash: `${f2(c - gap)} ${f2(gap)}`,
      rotate: 150 + i * 23,
      accent: i === 3,
    };
  });
  return {
    list,
    cx: 400,
    cy: 200,
    viewBox: "0 0 400 400",
    width: [1.25, 3],
    dot: 0,
    decorative: true,
    moves: [],
    css: "",
  };
}

export function ringSpec(input: RingSpecInput): RingSpec {
  if (input.placement === "corner") return cornerRingSpec(input.seed, input.quiet);
  if (input.placement === "band") return bandRingSpec();
  return heroRingSpec(input);
}
