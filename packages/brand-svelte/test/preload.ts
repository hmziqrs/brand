import { plugin } from "bun";
import { sveltePlugin } from "@lostgradient/bun-plugin-svelte";

await plugin(sveltePlugin({ generate: "client" }));
