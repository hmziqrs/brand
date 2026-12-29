import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import type { Browser, View } from "./browser.ts";
import { pooled, type Shots } from "./capture.ts";
import { attempt, type Failure } from "./retry.ts";
import { serveImages } from "./server.ts";

export type SheetPart = "header" | "scrolled" | "footer";
export type Sheet = { part: SheetPart; page: string; path: string };

const GAP = 24;
const DESKTOP_CROP: Readonly<Record<SheetPart, number>> = { header: 560, scrolled: 360, footer: 900 };

const imageOf = (shots: Shots, part: SheetPart): string | undefined => {
  if (part === "footer") return shots.footer;
  return part === "header" ? shots.tiles[0] : shots.scrolled;
};

const escaped = (text: string): string =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const isPhone = (view: View): boolean => view.width < 768;

export function sheetHtml(cells: readonly { label: string; src: string }[], view: View, part: SheetPart): string {
  const height = isPhone(view) ? view.height : DESKTOP_CROP[part];
  const align = part === "footer" ? "bottom" : "top";
  const figures = cells
    .map(
      ({ label, src }) =>
        `<figure><figcaption>${escaped(label)}</figcaption><img src="${escaped(src)}" alt=""></figure>`,
    )
    .join("");
  return `<!doctype html><meta charset="utf-8"><style>
body{margin:0;padding:${GAP}px;background:#777;font:600 16px system-ui;color:#fff;display:flex;gap:${GAP}px;${isPhone(view) ? "" : "flex-direction:column;"}}
figure{margin:0}figcaption{padding-bottom:8px}
img{display:block;width:${view.width}px;height:${height}px;object-fit:cover;object-position:${align}}
</style>${figures}`;
}

type Group = { name: string; view: View; members: Shots[] };

function groupsOf(shots: readonly Shots[]): Group[] {
  const groups = new Map<string, Group>();
  for (const shot of shots) {
    const name = `${shot.target.name}-${shot.view.width}-${shot.view.theme}`;
    const group = groups.get(name) ?? { name, view: shot.view, members: [] };
    group.members.push(shot);
    groups.set(name, group);
  }
  return [...groups.values()].filter((group) => group.members.length > 1);
}

type Sheeter = { browser: Browser; out: string; origin: string };

function cellsOf(out: string, members: readonly Shots[], part: SheetPart): { label: string; src: string }[] {
  return members.flatMap((shot) => {
    const image = imageOf(shot, part);
    if (image === undefined) return [];
    const src = `/${relative(out, image).split(sep).map(encodeURIComponent).join("/")}`;
    return [{ label: `${shot.site} ${shot.target.path}`, src }];
  });
}

async function writeGroup({ browser, out, origin }: Sheeter, { name, view, members }: Group): Promise<Sheet[]> {
  const width = isPhone(view) ? members.length * (view.width + GAP) + GAP : view.width + 2 * GAP;
  const tab = await browser.tab({ width, height: view.height, theme: view.theme });
  const sheets: Sheet[] = [];
  try {
    for (const part of ["header", "scrolled", "footer"] as const) {
      const cells = cellsOf(out, members, part);
      if (cells.length < 2) continue;
      const html = join(out, "sheets", `${name}-${part}.html`);
      const path = join(out, "sheets", `${name}-${part}.png`);
      writeFileSync(html, sheetHtml(cells, view, part));
      await tab.open(`${origin}/sheets/${encodeURIComponent(`${name}-${part}.html`)}`);
      await tab.screenshot(path, true);
      rmSync(html);
      sheets.push({ part, page: members[0]?.target.name ?? name, path });
    }
  } finally {
    await tab.close();
  }
  return sheets;
}

export async function writeSheets(
  browser: Browser,
  out: string,
  shots: readonly Shots[],
  delays?: readonly number[],
): Promise<{ sheets: Sheet[]; failures: Failure[] }> {
  mkdirSync(join(out, "sheets"), { recursive: true });
  const server = await serveImages(out);
  const sheets: Sheet[] = [];
  const failures: Failure[] = [];
  try {
    const results = await pooled(groupsOf(shots), browser.tabs, (group) =>
      attempt(
        `comparison image ${group.name}`,
        () => writeGroup({ browser, out, origin: server.origin }, group),
        delays,
      ),
    );
    for (const { done = [], failed } of results) {
      sheets.push(...done);
      if (failed !== undefined) failures.push(failed);
    }
  } finally {
    server.close();
  }
  return { sheets, failures };
}
