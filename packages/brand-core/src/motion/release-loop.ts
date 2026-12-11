export const loopWidth = 1000;
export const loopHeight = 440;
const R = 200;
const straight = loopWidth - 2 * R - 40;
const arc = Math.PI * R;
const total = 2 * straight + 2 * arc;

export const loopPath = `M ${R + 20} 20 H ${loopWidth - R - 20} A ${R} ${R} 0 0 1 ${loopWidth - R - 20} ${loopHeight - 20} H ${R + 20} A ${R} ${R} 0 0 1 ${R + 20} 20 Z`;

export const loopStops = [
  { f: straight / 2 / total, x: loopWidth / 2, y: 20 },
  { f: (straight + arc / 2) / total, x: loopWidth - 20, y: loopHeight / 2 },
  { f: (straight * 1.5 + arc) / total, x: loopWidth / 2, y: loopHeight - 20 },
  { f: (straight * 2 + arc * 1.5) / total, x: 20, y: loopHeight / 2 },
];

export const loopStart = (loopStops[0]?.f ?? 0) + 0.001;

export function loopPoint(f: number) {
  let s = (((f % 1) + 1) % 1) * total;
  if (s < straight) return { x: R + 20 + s, y: 20 };
  s -= straight;
  if (s < arc) {
    const a = s / R;
    return { x: loopWidth - R - 20 + R * Math.sin(a), y: loopHeight / 2 - R * Math.cos(a) };
  }
  s -= arc;
  if (s < straight) return { x: loopWidth - R - 20 - s, y: loopHeight - 20 };
  const a = (s - straight) / R;
  return { x: R + 20 - R * Math.sin(a), y: loopHeight / 2 + R * Math.cos(a) };
}

export function loopStage(progress: number) {
  const lead = (progress + 0.008) % 1;
  let active = loopStops.length - 1;
  loopStops.forEach((s, n) => {
    if (lead >= s.f) active = n;
  });
  const firstF = loopStops[0]?.f ?? 0;
  if (lead < firstF) active = loopStops.length - 1;
  const a = loopStops[active]?.f ?? 0;
  const b = active === loopStops.length - 1 ? firstF + 1 : (loopStops[active + 1]?.f ?? 1);
  const p = lead < a ? lead + 1 : lead;
  return { active, phase: Math.max(0, Math.min(1, (p - a) / (b - a))) };
}

export type InstallerState = { kind: "queued" | "building" | "built" | "signed" | "published"; share: number };

export function installerState(active: number, phase: number, i: number): InstallerState {
  if (active === 0) return { kind: "queued", share: 0 };
  if (active === 1) return { kind: "building", share: Math.max(0, Math.min(1, (phase - i * 0.09) / 0.55)) };
  if (active === 2) return phase > i * 0.16 ? { kind: "signed", share: 1 } : { kind: "built", share: 1 };
  return { kind: "published", share: 1 };
}

export type InstallerView = {
  state: "queued" | "building" | "built" | "signing" | "signed" | "published";
  share: number;
  busy: boolean;
  bar: boolean;
};

export function installerView(active: number, phase: number, i: number): InstallerView {
  const st = installerState(active, phase, i);
  const state =
    st.kind === "building" ? (st.share >= 1 ? "built" : "building") : st.kind === "built" ? "signing" : st.kind;
  return {
    state,
    share: st.share,
    busy: st.kind === "building" && st.share > 0 && st.share < 1,
    bar: st.kind === "building",
  };
}

export const installerStatuses = (sign: string) => ["queued", "building", "built", "signing", sign, "published"];

export function advanceLoop(progress: number, target: number | null, dt: number) {
  if (target === null) return (progress + dt / 11) % 1;
  let d = target - progress;
  if (d > 0.5) d -= 1;
  if (d < -0.5) d += 1;
  return (progress + d * (1 - Math.exp(-dt * 9)) + 1) % 1;
}

const samples = Array.from({ length: 240 }, (_, i) => ({ f: i / 240, ...loopPoint(i / 240) }));

export function nearestOnLoop(x: number, y: number) {
  let best = samples[0] ?? { f: 0, x: 0, y: 0 };
  let bd = Infinity;
  for (const s of samples) {
    const d = (s.x - x) ** 2 + (s.y - y) ** 2;
    if (d < bd) {
      bd = d;
      best = s;
    }
  }
  return best.f;
}

export const fillVersion = (text: string, version: string, previous: string) =>
  text.replaceAll("{version}", version).replaceAll("{previous}", previous);

export const bumpPatch = (version: string, by = 1) => version.replace(/(\d+)$/, (n) => String(Number(n) + by));
