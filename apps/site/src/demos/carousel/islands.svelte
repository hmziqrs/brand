<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import CarouselDemo from "./carousel.svelte";
	import IndexDemo from "./index.svelte";
	import LiveBentoCardDemo from "./live-bento-card.svelte";
	import MarqueeDemo from "./marquee.svelte";

	const demos: Partial<Record<string, Component>> = {
		"carousel": CarouselDemo,
		"index": IndexDemo,
		"live-bento-card": LiveBentoCardDemo,
		"marquee": MarqueeDemo,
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
