<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import ExperienceRailDemo from "./experience-rail.svelte";
	import IndexDemo from "./index.svelte";
	import ReleaseTimelineDemo from "./release-timeline.svelte";
	import TimelineDemo from "./timeline.svelte";

	const demos: Partial<Record<string, Component>> = {
		"experience-rail": ExperienceRailDemo,
		"index": IndexDemo,
		"release-timeline": ReleaseTimelineDemo,
		"timeline": TimelineDemo,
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
