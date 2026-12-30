import { plugin } from "bun";
import type { Renderer } from "./render.ts";

const CLIENT_SCRIPT = /<script>([\s\S]*?)<\/script>/g;
const RENDERED_SCRIPT = /<script\b[^>]*>[\s\S]*?<\/script>/g;
const RENDERED_SOURCE = /<script\b[^>]*\ssrc="([^"?]+\.astro)\?/g;

plugin({
  name: "astro-client-scripts",
  setup(build) {
    build.onLoad({ filter: /\.astro$/ }, async ({ path }) => {
      const source = await Bun.file(path).text();
      const scripts = [...source.matchAll(CLIENT_SCRIPT)].map((match) => match[1] ?? "");
      return { contents: scripts.join("\n"), loader: "ts" };
    });
  },
});

export async function mountPiece(
  renderer: Renderer,
  path: string,
  props: Record<string, unknown>,
  slots?: Record<string, string>,
): Promise<void> {
  const html = await renderer.render(path, { props, slots });
  document.dispatchEvent(new Event("astro:before-swap"));
  document.body.innerHTML = html.replace(RENDERED_SCRIPT, "");
  const sources = [...html.matchAll(RENDERED_SOURCE)].flatMap((match) => match[1] ?? []);
  for (const source of new Set(sources)) await import(source);
  document.dispatchEvent(new Event("astro:page-load"));
}
