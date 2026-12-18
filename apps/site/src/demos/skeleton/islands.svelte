<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import IndexDemo from "./index.svelte";
	import SkeletonDetailsDemo from "./skeleton-details.svelte";
	import SkeletonSettingsDemo from "./skeleton-settings.svelte";
	import SkeletonStatsDemo from "./skeleton-stats.svelte";
	import SkeletonTableDemo from "./skeleton-table.svelte";
	import SkeletonTextDemo from "./skeleton-text.svelte";
	import TableSkeletonRowsDemo from "./table-skeleton-rows.svelte";

	const demos: Partial<Record<string, Component>> = {
		"index": IndexDemo,
		"skeleton-details": SkeletonDetailsDemo,
		"skeleton-settings": SkeletonSettingsDemo,
		"skeleton-stats": SkeletonStatsDemo,
		"skeleton-table": SkeletonTableDemo,
		"skeleton-text": SkeletonTextDemo,
		"table-skeleton-rows": TableSkeletonRowsDemo,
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
