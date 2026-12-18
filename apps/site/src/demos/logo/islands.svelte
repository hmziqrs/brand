<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import DitherNameDemo from "./dither-name.svelte";
	import DotNameDemo from "./dot-name.svelte";
	import FitWordmarkDemo from "./fit-wordmark.svelte";
	import IndexDemo from "./index.svelte";
	import MarkDemo from "./mark.svelte";
	import PixelNameDemo from "./pixel-name.svelte";
	import PresetWallDemo from "./preset-wall.svelte";
	import WordmarkDemo from "./wordmark.svelte";

	const demos: Partial<Record<string, Component>> = {
		"dither-name": DitherNameDemo,
		"dot-name": DotNameDemo,
		"fit-wordmark": FitWordmarkDemo,
		"index": IndexDemo,
		"mark": MarkDemo,
		"pixel-name": PixelNameDemo,
		"preset-wall": PresetWallDemo,
		"wordmark": WordmarkDemo,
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
