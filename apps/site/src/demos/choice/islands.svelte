<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import CheckboxDemo from "./checkbox.svelte";
	import IndexDemo from "./index.svelte";
	import RadioGroupDemo from "./radio-group.svelte";
	import SwitchDemo from "./switch.svelte";
	import ToggleDemo from "./toggle.svelte";
	import ToggleGroupDemo from "./toggle-group.svelte";

	const demos: Partial<Record<string, Component>> = {
		"checkbox": CheckboxDemo,
		"index": IndexDemo,
		"radio-group": RadioGroupDemo,
		"switch": SwitchDemo,
		"toggle": ToggleDemo,
		"toggle-group": ToggleGroupDemo,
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
