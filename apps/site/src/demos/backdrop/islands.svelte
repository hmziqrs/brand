<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import ContourFieldDemo from "./contour-field.svelte";
	import DiagonalHatchDemo from "./diagonal-hatch.svelte";
	import DotFieldDemo from "./dot-field.svelte";
	import HeatFieldDemo from "./heat-field.svelte";
	import IndexDemo from "./index.svelte";
	import RingFieldDemo from "./ring-field.svelte";
	import SceneStageDemo from "./scene-stage.svelte";
	import WashGlowDemo from "./wash-glow.svelte";

	const demos: Partial<Record<string, Component>> = {
		"contour-field": ContourFieldDemo,
		"diagonal-hatch": DiagonalHatchDemo,
		"dot-field": DotFieldDemo,
		"heat-field": HeatFieldDemo,
		"index": IndexDemo,
		"ring-field": RingFieldDemo,
		"scene-stage": SceneStageDemo,
		"wash-glow": WashGlowDemo,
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
