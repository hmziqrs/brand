export type Node = {
  type: string;
  name?: string;
  data?: string;
  attribs?: Record<string, string>;
  children?: Node[];
  parent?: Node | null;
  startIndex?: number | null;
};

const MAX_SNIPPET = 140;

export function find(node: Node, test: (n: Node) => boolean): Node | undefined {
  for (const child of node.children ?? []) {
    if (child.type === "tag" && test(child)) return child;
    const hit = find(child, test);
    if (hit) return hit;
  }
  return undefined;
}

function collectAll(node: Node, test: (n: Node) => boolean, out: Node[]): void {
  for (const child of node.children ?? []) {
    if (child.type !== "text" && child.name !== undefined && test(child)) out.push(child);
    collectAll(child, test, out);
  }
}

export function findAll(node: Node, test: (n: Node) => boolean): Node[] {
  const out: Node[] = [];
  collectAll(node, test, out);
  return out;
}

export function textOf(node: Node): string {
  if (node.type === "text") return node.data ?? "";
  return (node.children ?? []).map(textOf).join("");
}

export const squash = (text: string): string => text.replace(/\s+/g, " ").trim();

export const clip = (text: string): string =>
  text.length > MAX_SNIPPET ? `${text.slice(0, MAX_SNIPPET - 3)}...` : text;

export const attr = (node: Node | undefined, name: string): string | undefined => node?.attribs?.[name];

export const hasSlot = (node: Node, slot: string): boolean => attr(node, "data-slot") === slot;

export function closest(node: Node | null | undefined, test: (n: Node) => boolean): Node | undefined {
  for (let n = node; n; n = n.parent) if (n.type !== "root" && test(n)) return n;
  return undefined;
}

export function slotOf(node: Node | null | undefined): string | undefined {
  return attr(
    closest(node, (n) => Boolean(attr(n, "data-slot"))),
    "data-slot",
  );
}

export function insideSlot(node: Node | null | undefined, slots: ReadonlySet<string>): boolean {
  return closest(node, (n) => slots.has(attr(n, "data-slot") ?? "")) !== undefined;
}

export const classesOf = (node: Node): string[] => (attr(node, "class") ?? "").split(/\s+/);
