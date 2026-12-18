<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import CommandPaletteDemo from "./command-palette.svelte";
	import DocsSearchDemo from "./docs-search.svelte";
	import IndexDemo from "./index.svelte";
	import SearchBoxDemo from "./search-box.svelte";
	import SearchModalDemo from "./search-modal.svelte";
	import UiCommandDemo from "./ui-command.svelte";

	const demos: Partial<Record<string, Component>> = {
		"command-palette": CommandPaletteDemo,
		"docs-search": DocsSearchDemo,
		"index": IndexDemo,
		"search-box": SearchBoxDemo,
		"search-modal": SearchModalDemo,
		"ui-command": UiCommandDemo,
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
