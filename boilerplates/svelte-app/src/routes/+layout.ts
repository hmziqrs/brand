import { docsSite } from "#lib/content.js";
import type { LayoutLoad } from "./$types";

export const load: LayoutLoad = async () => {
  const view = await docsSite();
  return { docSlugs: Object.keys(view.pages) };
};
