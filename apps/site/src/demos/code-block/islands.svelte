<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import CodeBlockDemo from "./code-block.svelte";
	import CodeLinesDemo from "./code-lines.svelte";
	import IndexDemo from "./index.svelte";
	import InlineCodeDemo from "./inline-code.svelte";
	import KbdDemo from "./kbd.svelte";

	const demos: Partial<Record<string, Component>> = {
		"code-block": CodeBlockDemo,
		"code-lines": CodeLinesDemo,
		"index": IndexDemo,
		"inline-code": InlineCodeDemo,
		"kbd": KbdDemo,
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
