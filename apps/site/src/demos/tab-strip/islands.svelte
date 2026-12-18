<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import IconsDemo from "./icons.svelte";
	import IndexDemo from "./index.svelte";
	import LineDemo from "./line.svelte";
	import PanelDemo from "./panel.svelte";
	import PressedDemo from "./pressed.svelte";
	import RouteDemo from "./route.svelte";
	import SegmentedDemo from "./segmented.svelte";
	import TabsDemo from "./tabs.svelte";

	const demos: Partial<Record<string, Component>> = {
		"icons": IconsDemo,
		"index": IndexDemo,
		"line": LineDemo,
		"panel": PanelDemo,
		"pressed": PressedDemo,
		"route": RouteDemo,
		"segmented": SegmentedDemo,
		"tabs": TabsDemo,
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
