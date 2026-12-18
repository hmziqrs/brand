<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import IndexDemo from "./index.svelte";
	import TypesetDemo from "./typeset.svelte";
	import TypographyDemo from "./typography.svelte";

	const demos: Partial<Record<string, Component>> = {
		"index": IndexDemo,
		"typeset": TypesetDemo,
		"typography": TypographyDemo,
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
