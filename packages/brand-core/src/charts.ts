export function niceTicks(min: number, max: number, count = 5): number[] {
  const stepOf = (rough: number, corr: number) => {
    const dc = rough === 0 ? 1 : Math.floor(Math.log10(Math.abs(rough))) + 1;
    const scale = dc !== 1 ? 0.05 : 0.1;
    return (Math.ceil(rough / 10 ** dc / scale) + corr) * scale * 10 ** dc;
  };
  const calc = (corr: number): { step: number; lo: number; hi: number } => {
    const step = stepOf((max - min) / (count - 1), corr);
    const middle = min <= 0 && max >= 0 ? 0 : (min + max) / 2 - (((min + max) / 2) % step);
    let below = Math.ceil((middle - min) / step);
    let up = Math.ceil((max - middle) / step);
    const total = below + up + 1;
    if (total > count) return calc(corr + 1);
    if (total < count) {
      if (max > 0) up += count - total;
      else below += count - total;
    }
    return { step, lo: middle - below * step, hi: middle + up * step };
  };
  const { step, lo, hi } = calc(0);
  const out: number[] = [];
  for (let v = lo; v <= hi + 0.1 * step + 1e-9; v += step) out.push(Number(v.toFixed(10)));
  return out;
}

function monotoneTangents(m: number[], n: number): number[] {
  const m0 = m[0] ?? 0;
  const mLast = m[n - 2] ?? 0;
  const t = [m0];
  for (let i = 1; i < n - 1; i++) {
    const prev = m[i - 1] ?? 0;
    const cur = m[i] ?? 0;
    t.push(prev * cur <= 0 ? 0 : (prev + cur) / 2);
  }
  t.push(mLast);
  if (n > 2) {
    t[0] = (3 * m0 - (t[1] ?? 0)) / 2;
    t[n - 1] = (3 * mLast - (t[n - 2] ?? 0)) / 2;
  }
  return t;
}

export function monotonePath(pts: { x: number; y: number }[]): string {
  const n = pts.length;
  const first = pts[0];
  if (!first) return "";
  const second = pts[1];
  if (!second) return `M${first.x},${first.y}`;
  const dx = second.x - first.x;
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const cur = pts[i];
    const next = pts[i + 1];
    if (cur && next) m.push((next.y - cur.y) / dx);
  }
  const t = monotoneTangents(m, n);
  let d = `M${first.x},${first.y}`;
  for (let i = 0; i < n - 1; i++) {
    const cur = pts[i];
    const next = pts[i + 1];
    if (!cur || !next) continue;
    const ti = t[i] ?? 0;
    const tNext = t[i + 1] ?? 0;
    d += `C${cur.x + dx / 3},${cur.y + (ti * dx) / 3} ${next.x - dx / 3},${next.y - (tNext * dx) / 3} ${next.x},${next.y}`;
  }
  return d;
}
