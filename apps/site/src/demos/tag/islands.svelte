<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import BadgeDemo from "./badge.svelte";
	import IndexDemo from "./index.svelte";
	import OutlineDemo from "./outline.svelte";
	import SoftDemo from "./soft.svelte";
	import SolidDemo from "./solid.svelte";

	const demos: Partial<Record<string, Component>> = {
		"badge": BadgeDemo,
		"index": IndexDemo,
		"outline": OutlineDemo,
		"soft": SoftDemo,
		"solid": SolidDemo,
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
