import { plugin } from "bun";
import { afterEach } from "bun:test";
import { sveltePlugin } from "@lostgradient/bun-plugin-svelte";

await plugin(sveltePlugin({ generate: "client" }));

const { cleanup } = await import("@testing-library/svelte");

afterEach(() => {
  cleanup();
  document.body.removeAttribute("style");
  document.body.innerHTML = "";
});
