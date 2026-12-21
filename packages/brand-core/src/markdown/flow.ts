import type { Plugin } from "unified";
import type { Element, ElementContent, Root } from "hast";
import { drawFences, parseOutline, splitNote, type OutlineNode } from "./fence.ts";
import { el, text } from "./hast.ts";

const stageClass =
  "relative pb-6 ps-8 last:pb-0 before:absolute before:top-[0.42rem] before:start-0 before:size-3.25 before:rounded-full before:border-[1.75px] before:border-primary before:bg-background not-last:after:absolute not-last:after:top-[1.45rem] not-last:after:bottom-1 not-last:after:start-[calc(0.4rem-0.5px)] not-last:after:w-px not-last:after:bg-border";
const lineClass = "flex flex-wrap gap-x-3 wrap-anywhere";
const stepsClass = "mt-1 flex flex-col gap-1";
const nestedClass = "mt-1 flex flex-col gap-1 border-s ps-4";

function inline(label: string): ElementContent[] {
  return label
    .split(/`([^`]+)`/)
    .map((part, i) => (i % 2 ? el("code", { class: "font-mono" }, text(part)) : text(part)))
    .filter((node) => node.type !== "text" || node.value !== "");
}

function lineOf(label: string, className: string): Element {
  const { name, note } = splitNote(label.replace(/^(?:->|→)\s*/, ""));
  const parts = [el("span", { class: className }, ...inline(name))];
  if (note) parts.push(el("span", { class: "text-muted-foreground" }, ...inline(note)));
  return el("div", { class: lineClass }, ...parts);
}

function stepsOf(steps: OutlineNode[], className: string): Element[] {
  if (!steps.length) return [];
  const items = steps.map((step) =>
    el("li", {}, lineOf(step.label, "text-foreground"), ...stepsOf(step.children, nestedClass)),
  );
  return [el("ol", { class: className }, ...items)];
}

function draw(source: string, lang: string): Element | undefined {
  const stages = lang === "flow" ? parseOutline(source) : [];
  if (!stages.length) return undefined;
  const items = stages.map((stage) =>
    el(
      "li",
      { class: stageClass },
      lineOf(stage.label, "font-medium text-foreground"),
      ...stepsOf(stage.children, stepsClass),
    ),
  );
  return el("ol", { class: "p-4 text-code" }, ...items);
}

export const flow: Plugin<[], Root> = () => drawFences("flow", draw);
