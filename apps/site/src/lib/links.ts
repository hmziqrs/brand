import storybook from "../data/storybook-map.json";

const source = "https://github.com/hmziqrs/brand";
const docs = "/docs/";
const map: Record<string, string> = storybook;

const pick = (key: string): string | undefined => (Object.hasOwn(map, key) ? map[key] : undefined);

export const docsForStory = (id: string): string => pick(id) ?? pick(id.split("--")[0] ?? id) ?? docs;

export const links = {
  pieces: docs,
  rules: `${source}/blob/master/AGENTS.md`,
  github: source,
  story: docsForStory,
};
