<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import BulletsDemo from "./bullets.svelte";
	import CheckListDemo from "./check-list.svelte";
	import ChecksDemo from "./checks.svelte";
	import DocsBlocksDemo from "./docs-blocks.svelte";
	import IndexDemo from "./index.svelte";
	import ProseDemo from "./prose.svelte";
	import PullQuoteDemo from "./pull-quote.svelte";
	import RichBlocksDemo from "./rich-blocks.svelte";
	import SummaryBoxDemo from "./summary-box.svelte";

	const demos: Partial<Record<string, Component>> = {
		"bullets": BulletsDemo,
		"check-list": CheckListDemo,
		"checks": ChecksDemo,
		"docs-blocks": DocsBlocksDemo,
		"index": IndexDemo,
		"prose": ProseDemo,
		"pull-quote": PullQuoteDemo,
		"rich-blocks": RichBlocksDemo,
		"summary-box": SummaryBoxDemo,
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
