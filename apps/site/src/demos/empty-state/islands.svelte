<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import DataStateDemo from "./data-state.svelte";
	import EmptyDemo from "./empty.svelte";
	import EmptyNoteDemo from "./empty-note.svelte";
	import EmptyStateDemo from "./empty-state.svelte";
	import ErrorStateDemo from "./error-state.svelte";
	import IndexDemo from "./index.svelte";
	import NoResultsDemo from "./no-results.svelte";
	import StatusPanelDemo from "./status-panel.svelte";

	const demos: Partial<Record<string, Component>> = {
		"data-state": DataStateDemo,
		"empty": EmptyDemo,
		"empty-note": EmptyNoteDemo,
		"empty-state": EmptyStateDemo,
		"error-state": ErrorStateDemo,
		"index": IndexDemo,
		"no-results": NoResultsDemo,
		"status-panel": StatusPanelDemo,
	};

	let { demo }: { demo: string } = $props();
	let portalTo = $state<HTMLElement>();
	const Demo = $derived(demos[demo]);
</script>

<div bind:this={portalTo} data-portal-target class="contents"></div>
<BitsConfig defaultPortalTo={portalTo}>
	{#if Demo}
		<Demo />
	{/if}
</BitsConfig>
