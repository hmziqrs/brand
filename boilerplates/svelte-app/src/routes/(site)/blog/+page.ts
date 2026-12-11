import { posts } from "#lib/content.js";

export async function load() {
  return { posts: await posts() };
}
