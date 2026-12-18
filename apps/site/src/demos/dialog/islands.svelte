<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import AlertDialogDemo from "./alert-dialog.svelte";
	import DialogDemo from "./dialog.svelte";
	import DrawerDemo from "./drawer.svelte";
	import IndexDemo from "./index.svelte";
	import RecordSheetDemo from "./record-sheet.svelte";
	import SheetDemo from "./sheet.svelte";

	const demos: Partial<Record<string, Component>> = {
		"alert-dialog": AlertDialogDemo,
		"dialog": DialogDemo,
		"drawer": DrawerDemo,
		"index": IndexDemo,
		"record-sheet": RecordSheetDemo,
		"sheet": SheetDemo,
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
