import type { View } from "./browser.ts";

export type Layout = { split: string[]; plainGlass: string[]; nestedGlass: string[] };

export const checksLayout = ({ width, theme }: View): boolean => width >= 1024 && theme === "dark";

export const measureLayout = String.raw`(() => {
  const layout = { split: [], plainGlass: [], nestedGlass: [] };
  const main = document.querySelector("main");
  if (!main) return JSON.stringify(layout);
  const windows = '[data-slot="product-window"],[data-slot="app-window"],[data-slot="app-mock"],[data-slot="drag-window"],[data-slot="terminal"],[data-slot="code-panel"]';
  const overlays = 'dialog,header,nav,[popover],[hidden],[role="dialog"],[role="menu"],[role="listbox"],[role="tooltip"],[data-docs-search-panel],[data-slot*="dialog"],[data-slot*="popover"],[data-slot*="menu"],[data-slot*="sheet"],[data-slot*="search"]';
  const outside = windows + ',nav,aside,footer,dialog,figure,table,li,a,button,form,[role="dialog"],[role="img"],[data-slot$="card"],[data-slot="surface-tile"],[data-slot*="hero"],[data-slot*="rail"]';
  const objects = windows + ',[data-slot="shader-material"],img,picture,video,canvas,iframe,pre,form,input,textarea';
  const textTags = "p,li,dd,dt,h2,h3,h4,h5,h6,blockquote";
  const squash = (text) => (text ?? "").replace(/\s+/g, " ").trim();
  const boxOf = (node) => node.getBoundingClientRect();
  const seen = (node) => {
    const box = boxOf(node);
    const style = getComputedStyle(node);
    return box.width > 4 && box.height > 4 && style.visibility !== "hidden" && Number(style.opacity) > 0.05;
  };
  const nameOf = (node) => squash(node.textContent).slice(0, 60);
  const rtl = getComputedStyle(main).direction === "rtl";

  const besides = (block, other) => {
    const a = boxOf(block);
    const b = boxOf(other);
    const after = rtl ? b.right <= a.left + 1 : b.left >= a.right - 1;
    return after && b.top < a.bottom && b.bottom > a.top;
  };
  const isReading = (node, level) => {
    if (!seen(node) || node.matches("nav,aside") || node.matches(objects) || node.querySelector(objects)) return false;
    const inner = [...node.querySelectorAll("h1,h2,h3,h4,h5,h6")][0];
    const peer = inner && Number(inner.tagName[1]) <= level && !inner.closest(outside);
    if (peer) return false;
    const texts = [...(node.matches(textTags) ? [node] : []), ...node.querySelectorAll(textTags)];
    const outer = texts.filter((text) => !texts.some((other) => other !== text && other.contains(text)));
    return outer.map((text) => squash(text.textContent)).join(" ").split(" ").length >= 8;
  };
  for (const heading of main.querySelectorAll("h1,h2,h3")) {
    if (!seen(heading) || heading.closest(outside)) continue;
    const article = heading.closest("article");
    if (article && !article.querySelector("h1")) continue;
    const level = Number(heading.tagName[1]);
    for (let block = heading; block !== main && block.parentElement; block = block.parentElement) {
      if (block !== heading && block.querySelector(objects)) break;
      const beside = [...block.parentElement.children].some(
        (other) => other !== block && besides(block, other) && isReading(other, level),
      );
      if (beside) layout.split.push(nameOf(heading));
      if (beside || block.tagName === "SECTION") break;
    }
  }

  const glasses = [...main.querySelectorAll('[data-slot="glass"]')];
  if (glasses.length === 0) return JSON.stringify(layout);
  const hasPicture = (node) =>
    node.matches('[data-slot="shader-material"],[data-slot="material-grid"],img,video,canvas') ||
    getComputedStyle(node).backgroundImage.includes("url(");
  const pictures = [...document.body.querySelectorAll("*")].filter((node) => hasPicture(node) && seen(node));
  const covered = (glass) => {
    const box = boxOf(glass);
    return pictures.some((picture) => {
      if (glass.contains(picture)) return false;
      const over = boxOf(picture);
      const width = Math.min(box.right, over.right) - Math.max(box.left, over.left);
      const height = Math.min(box.bottom, over.bottom) - Math.max(box.top, over.top);
      return width > 0 && height > 0 && width * height >= box.width * box.height * 0.5;
    });
  };
  for (const glass of glasses) {
    if (!seen(glass) || glass.closest(windows) || glass.closest(overlays)) continue;
    if (glass.parentElement.closest('[data-slot="glass"]')) layout.nestedGlass.push(nameOf(glass));
    else if (!covered(glass)) layout.plainGlass.push(nameOf(glass));
  }
  return JSON.stringify(layout);
})()`;

export function layoutProblems(layout: Layout): string[] {
  return [
    ...layout.split.map((name) => `heading "${name}" has its text beside it; put the heading above its content`),
    ...layout.plainGlass.map(
      (name) => `glass "${name}" sits on the plain page; put it over a material, picture or video`,
    ),
    ...layout.nestedGlass.map((name) => `glass "${name}" sits inside glass; drop the inner one`),
  ];
}
