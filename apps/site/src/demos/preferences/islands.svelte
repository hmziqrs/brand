<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import IndexDemo from "./index.svelte";
	import LocaleSuggestDemo from "./locale-suggest.svelte";
	import LocaleSwitcherDemo from "./locale-switcher.svelte";
	import ThemeToggleDemo from "./theme-toggle.svelte";

	const demos: Partial<Record<string, Component>> = {
		"index": IndexDemo,
		"locale-suggest": LocaleSuggestDemo,
		"locale-switcher": LocaleSwitcherDemo,
		"theme-toggle": ThemeToggleDemo,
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
