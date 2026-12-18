<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import IndexDemo from "./index.svelte";
	import ItemDemo from "./item.svelte";
	import ListRowDemo from "./list-row.svelte";

	const demos: Partial<Record<string, Component>> = {
		"index": IndexDemo,
		"item": ItemDemo,
		"list-row": ListRowDemo,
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
