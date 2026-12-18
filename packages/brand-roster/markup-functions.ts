const docsHrefForSlug = (slug: string) => "/docs/" + slug;

export const markupFunctions = { docsHrefForSlug } as const;
export type MarkupFunctionName = keyof typeof markupFunctions;

export function markupFunction(name: string): (typeof markupFunctions)[MarkupFunctionName] {
  if (!Object.hasOwn(markupFunctions, name)) throw new Error(`Unknown markup function ${name}.`);
  return markupFunctions[name as MarkupFunctionName];
}
