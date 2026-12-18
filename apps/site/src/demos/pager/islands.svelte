<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import DocsPagerDemo from "./docs-pager.svelte";
	import IndexDemo from "./index.svelte";
	import PagerLinkDemo from "./pager-link.svelte";

	const demos: Partial<Record<string, Component>> = {
		"docs-pager": DocsPagerDemo,
		"index": IndexDemo,
		"pager-link": PagerLinkDemo,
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
