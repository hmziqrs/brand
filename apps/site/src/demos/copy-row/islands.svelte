<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import CardDemo from "./card.svelte";
	import ControlDemo from "./control.svelte";
	import FitDemo from "./fit.svelte";
	import IndexDemo from "./index.svelte";
	import PartsDemo from "./parts.svelte";
	import WideDemo from "./wide.svelte";

	const demos: Partial<Record<string, Component>> = {
		"card": CardDemo,
		"control": ControlDemo,
		"fit": FitDemo,
		"index": IndexDemo,
		"parts": PartsDemo,
		"wide": WideDemo,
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
