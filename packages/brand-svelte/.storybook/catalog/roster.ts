import roster from "../../../brand-roster/pieces.json";

export const areas = {
  navigation: "Navigation",
  code: "Code & Copy",
  inputs: "Inputs & Controls",
  feedback: "Feedback",
  surfaces: "Cards & Surfaces",
  content: "Content & Docs",
  sections: "Site Sections",
  app: "App",
} as const;

export type Area = keyof typeof areas;

type RosterPiece = {
  name: string;
  svelte: string | null;
  job: string;
  visual: string;
  sharedJobReason?: string;
};

export type CatalogPiece = {
  name: string;
  story: string;
  job: string;
  task: string;
  visual: string;
  reason?: string;
};

export type JobGroup = {
  job: string;
  task: string;
  pieces: CatalogPiece[];
};

const readable = (slug: string) => {
  const words = slug.replaceAll("-", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const storyId = /^[a-z0-9][a-z0-9-]*--[a-z0-9][a-z0-9-]*$/;

const catalog: CatalogPiece[] = roster.pieces.flatMap((piece: RosterPiece) =>
  typeof piece.svelte === "string" && storyId.test(piece.svelte) && piece.job.includes("/")
    ? [
        {
          name: piece.name,
          story: piece.svelte,
          job: piece.job,
          task: readable(piece.job.slice(piece.job.indexOf("/") + 1)),
          visual: piece.visual,
          reason: piece.sharedJobReason,
        },
      ]
    : [],
);

export const piecesIn = (area: Area) => catalog.filter((piece) => piece.job.startsWith(`${area}/`));

const comparisonJobs = ["code/copy-bar", "navigation/tab-strip", "navigation/section-rail"];

export const groupByJob = (pieces: CatalogPiece[]): JobGroup[] => {
  const groups = new Map<string, JobGroup>();
  for (const piece of pieces) {
    const group = groups.get(piece.job) ?? { job: piece.job, task: piece.task, pieces: [] };
    group.pieces.push(piece);
    groups.set(piece.job, group);
  }
  for (const group of groups.values()) group.pieces.sort((a, b) => a.name.localeCompare(b.name));
  return [...groups.values()].sort((a, b) => {
    const rank = Number(comparisonJobs.includes(b.job)) - Number(comparisonJobs.includes(a.job));
    return rank || a.job.localeCompare(b.job);
  });
};

export const matches = (piece: CatalogPiece, query: string) => {
  const needle = query.trim().toLowerCase();
  return (
    !needle || [piece.name, piece.task, piece.job, piece.visual].some((text) => text.toLowerCase().includes(needle))
  );
};

const globalsParam = (globals: Record<string, string | undefined>) =>
  Object.entries(globals)
    .flatMap(([key, value]) => (value ? [`${key}:${value}`] : []))
    .join(";");

export const previewUrl = (story: string, globals: Record<string, string | undefined>) => {
  const param = globalsParam(globals);
  return `iframe.html?id=${story}&viewMode=story${param ? `&globals=${param}` : ""}`;
};

export const managerUrl = (story: string, globals: Record<string, string | undefined>) => {
  const param = globalsParam(globals);
  return `./?path=/story/${story}${param ? `&globals=${param}` : ""}`;
};
