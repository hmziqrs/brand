<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import GlassDemo from "./glass.svelte";
	import IndexDemo from "./index.svelte";
	import MaterialCardDemo from "./material-card.svelte";
	import MaterialStageDemo from "./material-stage.svelte";
	import MaterialTextDemo from "./material-text.svelte";
	import SceneDemo from "./scene.svelte";
	import ShaderMaterialDemo from "./shader-material.svelte";

	const demos: Partial<Record<string, Component>> = {
		"glass": GlassDemo,
		"index": IndexDemo,
		"material-card": MaterialCardDemo,
		"material-stage": MaterialStageDemo,
		"material-text": MaterialTextDemo,
		"scene": SceneDemo,
		"shader-material": ShaderMaterialDemo,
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
