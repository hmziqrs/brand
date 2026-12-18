<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import CollapsibleDemo from "./collapsible.svelte";
	import DocsSidebarDemo from "./docs-sidebar.svelte";
	import IndexDemo from "./index.svelte";
	import MarkerDemo from "./marker.svelte";
	import NumberedDemo from "./numbered.svelte";
	import PartsDemo from "./parts.svelte";
	import PostContentsDemo from "./post-contents.svelte";
	import RouteDemo from "./route.svelte";
	import ScrollspyDemo from "./scrollspy.svelte";
	import StaticDemo from "./static.svelte";

	const demos: Partial<Record<string, Component>> = {
		"collapsible": CollapsibleDemo,
		"docs-sidebar": DocsSidebarDemo,
		"index": IndexDemo,
		"marker": MarkerDemo,
		"numbered": NumberedDemo,
		"parts": PartsDemo,
		"post-contents": PostContentsDemo,
		"route": RouteDemo,
		"scrollspy": ScrollspyDemo,
		"static": StaticDemo,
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
