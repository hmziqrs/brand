<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import ChartDemo from "./chart.svelte";
	import IndexDemo from "./index.svelte";
	import ProductVisualsDemo from "./product-visuals.svelte";

	const demos: Partial<Record<string, Component>> = {
		"chart": ChartDemo,
		"index": IndexDemo,
		"product-visuals": ProductVisualsDemo,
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
