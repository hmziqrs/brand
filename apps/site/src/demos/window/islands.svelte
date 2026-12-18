<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import AppMockDemo from "./app-mock.svelte";
	import DragWindowDemo from "./drag-window.svelte";
	import IndexDemo from "./index.svelte";
	import ProductWindowDemo from "./product-window.svelte";
	import WindowChromeDemo from "./window-chrome.svelte";

	const demos: Partial<Record<string, Component>> = {
		"app-mock": AppMockDemo,
		"drag-window": DragWindowDemo,
		"index": IndexDemo,
		"product-window": ProductWindowDemo,
		"window-chrome": WindowChromeDemo,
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
