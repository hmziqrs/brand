<script lang="ts">
	import { svelteBlocks } from "./kit-svelte.ts";
	import { createRawSnippet, type Component } from "svelte";

	let {
		name,
		props,
		slots,
	}: { name: string; props: Record<string, unknown>; slots: Record<string, string> } = $props();

	const Piece = $derived(svelteBlocks[name] as Component<Record<string, unknown>> | undefined);
	const snippets = $derived(
		Object.fromEntries(
			Object.entries(slots).map(([slot, html]) => [
				slot === "default" ? "children" : slot,
				createRawSnippet(() => ({ render: () => html })),
			]),
		),
	);
</script>

{#if Piece}
	<Piece {...props} {...snippets} />
{/if}
