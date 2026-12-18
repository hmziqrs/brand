<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import IndexDemo from "./index.svelte";
	import ProgressDemo from "./progress.svelte";
	import RingGaugeDemo from "./ring-gauge.svelte";
	import SegmentedMeterDemo from "./segmented-meter.svelte";
	import SpinnerDemo from "./spinner.svelte";
	import StatusRingDemo from "./status-ring.svelte";
	import UsageMeterDemo from "./usage-meter.svelte";

	const demos: Partial<Record<string, Component>> = {
		"index": IndexDemo,
		"progress": ProgressDemo,
		"ring-gauge": RingGaugeDemo,
		"segmented-meter": SegmentedMeterDemo,
		"spinner": SpinnerDemo,
		"status-ring": StatusRingDemo,
		"usage-meter": UsageMeterDemo,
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
