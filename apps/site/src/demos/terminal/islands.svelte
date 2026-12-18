<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import IndexDemo from "./index.svelte";
	import TerminalBodyDemo from "./terminal-body.svelte";
	import TerminalLineDemo from "./terminal-line.svelte";
	import TerminalWindowDemo from "./terminal-window.svelte";

	const demos: Partial<Record<string, Component>> = {
		"index": IndexDemo,
		"terminal-body": TerminalBodyDemo,
		"terminal-line": TerminalLineDemo,
		"terminal-window": TerminalWindowDemo,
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
