<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import DiagonalHatchDemo from "./diagonal-hatch.svelte";
	import DotFieldDemo from "./dot-field.svelte";
	import HeatFieldDemo from "./heat-field.svelte";
	import IndexDemo from "./index.svelte";
	import MaterialGridDemo from "./material-grid.svelte";
	import MaterialWashDemo from "./material-wash.svelte";
	import RingFieldDemo from "./ring-field.svelte";
	import SceneStageDemo from "./scene-stage.svelte";
	import VoxelFieldDemo from "./voxel-field.svelte";
	import WashGlowDemo from "./wash-glow.svelte";

	const demos: Partial<Record<string, Component>> = {
		"diagonal-hatch": DiagonalHatchDemo,
		"dot-field": DotFieldDemo,
		"heat-field": HeatFieldDemo,
		"index": IndexDemo,
		"material-grid": MaterialGridDemo,
		"material-wash": MaterialWashDemo,
		"ring-field": RingFieldDemo,
		"scene-stage": SceneStageDemo,
		"voxel-field": VoxelFieldDemo,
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
