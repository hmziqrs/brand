<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import BigNumbersDemo from "./big-numbers.svelte";
	import IndexDemo from "./index.svelte";
	import MetricTrendDemo from "./metric-trend.svelte";
	import RollingNumberDemo from "./rolling-number.svelte";
	import StatCardDemo from "./stat-card.svelte";
	import StatTileDemo from "./stat-tile.svelte";

	const demos: Partial<Record<string, Component>> = {
		"big-numbers": BigNumbersDemo,
		"index": IndexDemo,
		"metric-trend": MetricTrendDemo,
		"rolling-number": RollingNumberDemo,
		"stat-card": StatCardDemo,
		"stat-tile": StatTileDemo,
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
