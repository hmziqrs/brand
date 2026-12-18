<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import HoverCardDemo from "./hover-card.svelte";
	import IndexDemo from "./index.svelte";
	import PopoverDemo from "./popover.svelte";
	import TooltipDemo from "./tooltip.svelte";

	const demos: Partial<Record<string, Component>> = {
		"hover-card": HoverCardDemo,
		"index": IndexDemo,
		"popover": PopoverDemo,
		"tooltip": TooltipDemo,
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
