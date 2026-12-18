<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import CountDemo from "./count.svelte";
	import FilterChipDemo from "./filter-chip.svelte";
	import IndexDemo from "./index.svelte";
	import LinkDemo from "./link.svelte";
	import PressedDemo from "./pressed.svelte";
	import ToneDemo from "./tone.svelte";
	import TopicChipsDemo from "./topic-chips.svelte";

	const demos: Partial<Record<string, Component>> = {
		"count": CountDemo,
		"filter-chip": FilterChipDemo,
		"index": IndexDemo,
		"link": LinkDemo,
		"pressed": PressedDemo,
		"tone": ToneDemo,
		"topic-chips": TopicChipsDemo,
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
