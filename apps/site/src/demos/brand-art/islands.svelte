<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import BandArcsDemo from "./band-arcs.svelte";
	import CornerRingsDemo from "./corner-rings.svelte";
	import HorizonRingsDemo from "./horizon-rings.svelte";
	import IndexDemo from "./index.svelte";
	import LineArtDemo from "./line-art.svelte";
	import MarkerDemo from "./marker.svelte";
	import RingPresetsDemo from "./ring-presets.svelte";
	import RingsDemo from "./rings.svelte";

	const demos: Partial<Record<string, Component>> = {
		"band-arcs": BandArcsDemo,
		"corner-rings": CornerRingsDemo,
		"horizon-rings": HorizonRingsDemo,
		"index": IndexDemo,
		"line-art": LineArtDemo,
		"marker": MarkerDemo,
		"ring-presets": RingPresetsDemo,
		"rings": RingsDemo,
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
