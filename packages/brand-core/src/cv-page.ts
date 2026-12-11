import type { Tone } from "./tones.ts";
import type { LineArtKind } from "./motion/line-art.ts";

export type CvRole = {
  org: string;
  type: string;
  tone: Tone;
  role: string;
  dates: string;
  now?: boolean;
  stack: string[];
  lines: string[];
};

export type CvProject = {
  title: string;
  kind: string;
  category: string;
  art: LineArtKind;
  links: [label: string, href: string][];
};

export type CvData = {
  site: string;
  updated: string;
  name: string;
  role: string;
  about: string[];
  contact: { id: "email" | "telegram" | "x" | "linkedin"; label: string; href: string }[];
  download: { title: string; files: [label: string, href: string][] };
  skills: { group: string; items: string[] }[];
  span: string;
  roles: CvRole[];
  counts: [kind: string, label: string][];
  projects: CvProject[];
  legal: string;
};

export const cvRoleKey = (r: CvRole): string => r.org + r.dates;

export const cvLatest = (roles: readonly CvRole[]): string | undefined => {
  const r = roles.find((x) => x.now);
  return r && cvRoleKey(r);
};

export const cvProjectItems = (projects: readonly CvProject[]) =>
  projects.map((p) => ({
    title: p.title,
    tag: p.category,
    art: p.art,
    group: p.kind,
    meta: p.links.map(([l]) => l).join(" · "),
    href: (p.links.find(([l]) => l === "Web") ?? p.links[0])?.[1] ?? "",
  }));

export const cvProjectsLine = (
  projects: readonly CvProject[],
  counts: readonly (readonly [kind: string, label: string])[],
): string => counts.map(([kind, label]) => `${projects.filter((p) => p.kind === kind).length} ${label}`).join(" · ");
