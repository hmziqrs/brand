<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import CalendarDemo from "./calendar.svelte";
	import DatePickerDemo from "./date-picker.svelte";
	import IndexDemo from "./index.svelte";

	const demos: Partial<Record<string, Component>> = {
		"calendar": CalendarDemo,
		"date-picker": DatePickerDemo,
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
