<script lang="ts">
	import * as Kit from "@hmziqrs/brand-svelte";
	import { createRawSnippet, type Component } from "svelte";

	let {
		name,
		props,
		slots,
	}: { name: string; props: Record<string, unknown>; slots: Record<string, string> } = $props();

	const Piece = $derived((Kit as unknown as Record<string, Component | undefined>)[name]);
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
