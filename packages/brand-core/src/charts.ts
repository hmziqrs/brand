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

const fmt = (n: number): string => String(Math.round(n * 100) / 100);

export function monotonePath(pts: { x: number; y: number }[]): string {
  const n = pts.length;
  const first = pts[0];
  if (!first) return "";
  const second = pts[1];
  if (!second) return `M${fmt(first.x)},${fmt(first.y)}`;
  const dx = second.x - first.x;
  if (dx === 0) return pts.map((p, i) => `${i === 0 ? "M" : "L"}${fmt(p.x)},${fmt(p.y)}`).join("");
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const cur = pts[i];
    const next = pts[i + 1];
    if (cur && next) m.push((next.y - cur.y) / dx);
  }
  const t = monotoneTangents(m, n);
  let d = `M${fmt(first.x)},${fmt(first.y)}`;
  for (let i = 0; i < n - 1; i++) {
    const cur = pts[i];
    const next = pts[i + 1];
    if (!cur || !next) continue;
    const ti = t[i] ?? 0;
    const tNext = t[i + 1] ?? 0;
    d += `C${fmt(cur.x + dx / 3)},${fmt(cur.y + (ti * dx) / 3)} ${fmt(next.x - dx / 3)},${fmt(next.y - (tNext * dx) / 3)} ${fmt(next.x)},${fmt(next.y)}`;
  }
  return d;
}

export type TrendChartPointData = { label: string; value: number; previous?: number };

const HTML_ESCAPES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const escapeMarkup = (s: string) => s.replace(/[&<>"']/g, (c) => HTML_ESCAPES[c] ?? c);

export function trendChartLayout(points: readonly TrendChartPointData[], width: number, height: number) {
  const axisW = 36;
  const top = 8;
  const right = 8;
  const xH = 26;
  const plotW = Math.max(1, width - axisW - right);
  const plotH = height - top - xH;
  const last = points.length - 1;
  const ticks = niceTicks(0, Math.max(1, ...points.map((p) => Math.max(p.value, p.previous ?? 0))), 5);
  const yMax = ticks.at(-1) ?? 1;
  const step = points.length > 1 ? plotW / (points.length - 1) : 0;
  const xAt = (i: number) => axisW + i * step;
  const yAt = (v: number) => top + plotH * (1 - v / yMax);
  const line = monotonePath(points.map((p, i) => ({ x: xAt(i), y: yAt(p.value) })));
  const prev = points.some((p) => p.previous !== undefined)
    ? monotonePath(points.map((p, i) => ({ x: xAt(i), y: yAt(p.previous ?? 0) })))
    : "";
  const area = points.length ? `${line}L${xAt(last)},${yAt(0)}L${xAt(0)},${yAt(0)}Z` : "";
  const every = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor(plotW / 70))));
  return { axisW, top, plotW, plotH, last, ticks, step, every, xAt, yAt, line, prev, area };
}

export function trendChartSvg(
  points: readonly TrendChartPointData[],
  width: number,
  height: number,
  tickText: readonly string[],
): string {
  const g = trendChartLayout(points, width, height);
  const { axisW, top, plotW, plotH, last, every, xAt, yAt } = g;
  const ticks = g.ticks
    .map(
      (t, i) =>
        `<line x1="${axisW}" x2="${axisW + plotW}" y1="${yAt(t)}" y2="${yAt(t)}" stroke="var(--border)"/><text x="${axisW - 8}" y="${yAt(t)}" text-anchor="end" dominant-baseline="central" font-size="11" fill="var(--muted-foreground)">${escapeMarkup(tickText[i] ?? "")}</text>`,
    )
    .join("");
  const labels = points
    .map((p, i) =>
      (i % every === 0 && last - i >= every * 0.6) || i === last
        ? `<text x="${xAt(i)}" y="${top + plotH + 16}" text-anchor="${i === 0 ? "start" : i === last ? "end" : "middle"}" font-size="11" fill="var(--muted-foreground)">${escapeMarkup(p.label)}</text>`
        : "",
    )
    .join("");
  const prev = g.prev
    ? `<path d="${g.prev}" fill="none" stroke="var(--muted-foreground)" stroke-width="1.5" stroke-dasharray="4 4"/>`
    : "";
  return [
    ticks,
    labels,
    prev,
    `<path d="${g.area}" fill="var(--primary)" fill-opacity="0.12"/>`,
    `<path d="${g.line}" fill="none" stroke="var(--primary)" stroke-width="2"/>`,
    `<line data-trend-guide display="none" x1="0" x2="0" y1="${top}" y2="${top + plotH}" stroke="var(--border)"/>`,
    `<circle data-trend-dot display="none" cx="0" cy="0" r="4" fill="var(--background)" stroke="var(--primary)" stroke-width="2"/>`,
  ].join("");
}
