<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import AppPageDemo from "./app-page.svelte";
	import AspectRatioDemo from "./aspect-ratio.svelte";
	import BentoDemo from "./bento.svelte";
	import ContainerDemo from "./container.svelte";
	import EndDemo from "./end.svelte";
	import IndexDemo from "./index.svelte";
	import ResizablePanelGroupDemo from "./resizable-panel-group.svelte";
	import ScrollAreaDemo from "./scroll-area.svelte";
	import SectionDemo from "./section.svelte";
	import SectionBlockDemo from "./section-block.svelte";
	import StartDemo from "./start.svelte";
	import StatGridDemo from "./stat-grid.svelte";
	import ThemedImageDemo from "./themed-image.svelte";

	const demos: Partial<Record<string, Component>> = {
		"app-page": AppPageDemo,
		"aspect-ratio": AspectRatioDemo,
		"bento": BentoDemo,
		"container": ContainerDemo,
		"end": EndDemo,
		"index": IndexDemo,
		"resizable-panel-group": ResizablePanelGroupDemo,
		"scroll-area": ScrollAreaDemo,
		"section": SectionDemo,
		"section-block": SectionBlockDemo,
		"start": StartDemo,
		"stat-grid": StatGridDemo,
		"themed-image": ThemedImageDemo,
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
