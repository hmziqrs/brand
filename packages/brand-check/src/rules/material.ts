import type { Finding } from "../types.ts";
import { attr, classesOf, closest, find, findAll, hasSlot, insideSlot, squash, textOf, type Node } from "./dom.ts";
import { reportOn, type Page } from "./page.ts";

export const maxSurfaces = 3;
export const maxMaterials = 2;

export const textOnlyMessage =
  "material with only text on it; put a product window, phone or code window on it (SurfaceTile), or use a plain card";
export const directTextMessage =
  "text placed straight on a material; move it below the material, or put it in a frosted Glass panel";
export const surfaceCountMessage = `more than ${maxSurfaces} material surfaces besides the hero; keep the strongest and use plain cards for the rest`;
export const materialCountMessage = `more than ${maxMaterials} different materials on one page; use the site's own material again instead of a new one`;
export const ownMaterialMessage = "page uses materials but not the site's own; set the preset to the site's material";
export const plainGlassMessage =
  "glass on the plain page; put it over a material, picture or video, or use a Card on the page background";
export const nestedGlassMessage = "glass inside glass; keep the outer panel and drop the inner one";

const materialSlots = new Set(["shader-material", "material-grid"]);
const windowSlots = new Set([
  "product-window",
  "app-window",
  "app-mock",
  "app-table-frame",
  "drag-window",
  "window-chrome",
  "terminal",
  "terminal-window",
  "code-block",
  "code-panel",
  "code-lines",
  "docs-code",
  "reading-shell-frame",
  "phone",
  "phone-frame",
  "device-frame",
]);
const pictureTags = new Set(["img", "picture", "video", "canvas", "iframe", "pre"]);
const silentTags = new Set(["script", "style", "template", "noscript", "title", "desc"]);
const plate = /^bg-(?:background|card|popover|muted)$/;
const drawnBox = /^(?:border|ring-1|shadow-.+)$/;
const overlaySlot = /dialog|popover|menu|sheet|drawer|tooltip|toast|select|search|command|dropdown|nav-bar/;
const overlayRoles = new Set(["dialog", "menu", "listbox", "tooltip", "alertdialog"]);

const isMaterial = (node: Node): boolean => materialSlots.has(attr(node, "data-slot") ?? "");
const inMaterial = (node: Node): boolean => closest(node, isMaterial) !== undefined;
const presetsOf = (node: Node): string[] =>
  ["data-preset", "data-preset-light"].flatMap((name) => attr(node, name) ?? []);
const mainOf = (page: Page): Node | undefined => find(page.root, (n) => n.name === "main");
const titleOf = (node: Node): string => squash(textOf(node)).slice(0, 60);

function inHero(node: Node): boolean {
  if (closest(node, (n) => (attr(n, "data-slot") ?? "").includes("hero")) !== undefined) return true;
  const section = closest(node, (n) => n.name === "section" || n.name === "header");
  return section !== undefined && find(section, (n) => n.name === "h1") !== undefined;
}

function isObject(node: Node): boolean {
  if (inMaterial(node)) return false;
  if (windowSlots.has(attr(node, "data-slot") ?? "") || pictureTags.has(node.name ?? "")) return true;
  if (closest(node, (n) => attr(n, "data-surface-art") !== undefined) === undefined) return false;
  return classesOf(node).some((name) => drawnBox.test(name));
}

function looseText(node: Node, covered: (n: Node) => boolean): string {
  if (node.type === "text") return node.data ?? "";
  if (silentTags.has(node.name ?? "") || isMaterial(node) || covered(node)) return "";
  if (attr(node, "hidden") !== undefined || classesOf(node).includes("sr-only")) return "";
  return (node.children ?? []).map((child) => looseText(child, covered)).join(" ");
}

const nothing = (): boolean => false;
const onGlass = (node: Node): boolean => hasSlot(node, "glass");
const onPlate = (node: Node): boolean =>
  onGlass(node) || isObject(node) || classesOf(node).some((name) => plate.test(name));

const positioned = new Set(["relative", "absolute", "fixed", "sticky"]);
const floating = new Set(["absolute", "fixed"]);
const hasClass = (node: Node, names: ReadonlySet<string>): boolean => classesOf(node).some((name) => names.has(name));

function tileUnder(material: Node): Node | undefined {
  let layer: Node | undefined = closest(material, (n) => hasClass(n, floating));
  while (layer !== undefined) {
    const tile = closest(layer.parent, (n) => hasClass(n, positioned));
    if (tile === undefined || find(tile, (n) => n.name === "main" || n.name === "h1") !== undefined) return undefined;
    if (find(tile, isObject) !== undefined || squash(looseText(tile, nothing)) !== "") return tile;
    layer = hasClass(tile, floating) ? tile : undefined;
  }
  return undefined;
}

function tileProblem(tile: Node): { message: string; snippet: string } | undefined {
  const direct = squash(looseText(tile, onPlate));
  if (find(tile, isObject) !== undefined)
    return direct === "" ? undefined : { message: directTextMessage, snippet: direct };
  if (direct === "" && find(tile, onGlass) !== undefined) return undefined;
  return { message: textOnlyMessage, snippet: titleOf(tile) };
}

export function materialUse(page: Page, siteMaterial?: string | null): Finding[] {
  if (!page.source.includes("shader-material") && !page.source.includes("material-grid")) return [];
  const main = mainOf(page);
  if (main === undefined) return [];
  const all = findAll(main, isMaterial).filter((node) => closest(node.parent, isMaterial) === undefined);
  const surfaces = all.filter((node) => !inHero(node));
  const used = [...new Set(all.flatMap(presetsOf))];
  const report = (node: Node, message: string, snippet: string): Finding =>
    reportOn(page, "material-use", { node, message, snippet });
  const tiles = new Set(surfaces.flatMap((node) => tileUnder(node) ?? []));
  const found = [...tiles].flatMap((tile) => {
    const problem = tileProblem(tile);
    return problem === undefined ? [] : [report(tile, problem.message, problem.snippet)];
  });
  const fourth = surfaces[maxSurfaces];
  if (fourth !== undefined) found.push(report(fourth, surfaceCountMessage, `${surfaces.length} surfaces`));
  const third = all.find((node) => presetsOf(node).some((preset) => used.indexOf(preset) >= maxMaterials));
  if (third !== undefined) found.push(report(third, materialCountMessage, used.join(", ")));
  const [first] = all;
  if (first !== undefined && typeof siteMaterial === "string" && !used.includes(siteMaterial))
    found.push(report(first, `${ownMaterialMessage} (${siteMaterial})`, used.join(", ")));
  return found;
}

const isOverlay = (node: Node): boolean =>
  overlaySlot.test(attr(node, "data-slot") ?? "") ||
  overlayRoles.has(attr(node, "role") ?? "") ||
  ["dialog", "header", "nav"].includes(node.name ?? "") ||
  ["popover", "hidden", "data-docs-search-panel"].some((name) => attr(node, name) !== undefined);

const backgroundImage = /background(?:-image)?\s*:[^;]*url\(/;
const isGround = (node: Node): boolean =>
  isMaterial(node) || pictureTags.has(node.name ?? "") || backgroundImage.test(attr(node, "style") ?? "");
const isBoundary = (node: Node): boolean =>
  ["section", "article", "main", "li"].includes(node.name ?? "") || hasSlot(node, "surface-tile");

function subtreeHasGround(node: Node, skip: Node): boolean {
  for (const child of node.children ?? []) {
    if (child === skip) continue;
    if (child.type === "tag") {
      if (isGround(child)) return true;
      if (subtreeHasGround(child, skip)) return true;
    }
  }
  return false;
}

function hasGround(glass: Node): boolean {
  for (let n = glass.parent; n && n.type !== "root"; n = n.parent) {
    if (isGround(n)) return true;
    if (subtreeHasGround(n, glass)) return true;
    if (isBoundary(n)) return false;
  }
  return false;
}

export function glassGround(page: Page): Finding[] {
  if (!page.source.includes('data-slot="glass"') && !page.source.includes("data-slot='glass'")) return [];
  const main = mainOf(page);
  if (main === undefined) return [];
  return findAll(main, onGlass)
    .filter((glass) => !insideSlot(glass, windowSlots) && closest(glass, isOverlay) === undefined)
    .flatMap((glass) => {
      const nested = closest(glass.parent, onGlass) !== undefined;
      if (!nested && hasGround(glass)) return [];
      const message = nested ? nestedGlassMessage : plainGlassMessage;
      return [reportOn(page, "glass-ground", { node: glass, message, snippet: titleOf(glass) })];
    });
}
