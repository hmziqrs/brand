<script lang="ts">
	import { svelteBlocks } from "./kit-svelte.ts";
	import { createRawSnippet, type Component } from "svelte";

	let {
		name,
		props,
		slots,
	}: { name: string; props: Record<string, unknown>; slots: Record<string, string> } = $props();

	const loader = $derived(svelteBlocks[name]);
	const snippets = $derived(
		Object.fromEntries(
			Object.entries(slots).map(([slot, html]) => [
				slot === "default" ? "children" : slot,
				createRawSnippet(() => ({ render: () => html })),
			]),
		),
	);
</script>

{#if loader}
	{#await loader() then mod}
		{@const Piece = mod.default as Component<Record<string, unknown>>}
		<Piece {...props} {...snippets} />
	{/await}
{/if}
