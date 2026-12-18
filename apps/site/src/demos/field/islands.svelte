<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import AuthFieldDemo from "./auth-field.svelte";
	import FieldDemo from "./field.svelte";
	import FieldRowDemo from "./field-row.svelte";
	import FormDemo from "./form.svelte";
	import IndexDemo from "./index.svelte";
	import LabelDemo from "./label.svelte";
	import SettingRowDemo from "./setting-row.svelte";

	const demos: Partial<Record<string, Component>> = {
		"auth-field": AuthFieldDemo,
		"field": FieldDemo,
		"field-row": FieldRowDemo,
		"form": FormDemo,
		"index": IndexDemo,
		"label": LabelDemo,
		"setting-row": SettingRowDemo,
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
