<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import ComboboxDemo from "./combobox.svelte";
	import IndexDemo from "./index.svelte";
	import SelectDemo from "./select.svelte";

	const demos: Partial<Record<string, Component>> = {
		"combobox": ComboboxDemo,
		"index": IndexDemo,
		"select": SelectDemo,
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
