<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import AuthDividerDemo from "./auth-divider.svelte";
	import IndexDemo from "./index.svelte";
	import SeparatorDemo from "./separator.svelte";

	const demos: Partial<Record<string, Component>> = {
		"auth-divider": AuthDividerDemo,
		"index": IndexDemo,
		"separator": SeparatorDemo,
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
