<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import CatalogCardDemo from "./catalog-card.svelte";
	import ChannelCardDemo from "./channel-card.svelte";
	import IndexDemo from "./index.svelte";
	import OutlineCardDemo from "./outline-card.svelte";
	import PersonCardDemo from "./person-card.svelte";
	import PictureCardDemo from "./picture-card.svelte";
	import ProjectCardDemo from "./project-card.svelte";
	import ProviderCardDemo from "./provider-card.svelte";
	import SurfaceTileDemo from "./surface-tile.svelte";

	const demos: Partial<Record<string, Component>> = {
		"catalog-card": CatalogCardDemo,
		"channel-card": ChannelCardDemo,
		"index": IndexDemo,
		"outline-card": OutlineCardDemo,
		"person-card": PersonCardDemo,
		"picture-card": PictureCardDemo,
		"project-card": ProjectCardDemo,
		"provider-card": ProviderCardDemo,
		"surface-tile": SurfaceTileDemo,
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
