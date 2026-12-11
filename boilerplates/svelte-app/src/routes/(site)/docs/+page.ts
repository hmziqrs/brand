import { docsSite } from "#lib/content.js";

export async function load() {
  return { site: await docsSite() };
}
