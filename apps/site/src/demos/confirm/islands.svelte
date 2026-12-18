<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import ConfirmActionDemo from "./confirm-action.svelte";
	import IndexDemo from "./index.svelte";
	import InlineConfirmDemo from "./inline-confirm.svelte";

	const demos: Partial<Record<string, Component>> = {
		"confirm-action": ConfirmActionDemo,
		"index": IndexDemo,
		"inline-confirm": InlineConfirmDemo,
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
