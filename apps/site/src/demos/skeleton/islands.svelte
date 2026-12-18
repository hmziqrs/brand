<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import IndexDemo from "./index.svelte";
	import SkeletonSettingsDemo from "./skeleton-settings.svelte";

	const demos: Partial<Record<string, Component>> = {
		"index": IndexDemo,
		"skeleton-settings": SkeletonSettingsDemo,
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
