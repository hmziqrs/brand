<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import ButtonDemo from "./button.svelte";
	import ButtonGroupDemo from "./button-group.svelte";
	import ButtonLinkDemo from "./button-link.svelte";
	import IconButtonDemo from "./icon-button.svelte";
	import IndexDemo from "./index.svelte";

	const demos: Partial<Record<string, Component>> = {
		"button": ButtonDemo,
		"button-group": ButtonGroupDemo,
		"button-link": ButtonLinkDemo,
		"icon-button": IconButtonDemo,
		"index": IndexDemo,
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
