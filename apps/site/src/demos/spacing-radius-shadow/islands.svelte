<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import IndexDemo from "./index.svelte";
	import RadiusDemo from "./radius.svelte";
	import ShadowDemo from "./shadow.svelte";
	import SpacingDemo from "./spacing.svelte";

	const demos: Partial<Record<string, Component>> = {
		"index": IndexDemo,
		"radius": RadiusDemo,
		"shadow": ShadowDemo,
		"spacing": SpacingDemo,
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
