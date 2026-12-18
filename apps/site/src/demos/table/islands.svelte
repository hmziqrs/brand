<script lang="ts">
	import { BitsConfig } from "bits-ui";
	import type { Component } from "svelte";
	import AppTableFrameDemo from "./app-table-frame.svelte";
	import BulkActionBarDemo from "./bulk-action-bar.svelte";
	import DataTableDemo from "./data-table.svelte";
	import IndexDemo from "./index.svelte";
	import RowCheckboxDemo from "./row-checkbox.svelte";
	import SelectAllCheckboxDemo from "./select-all-checkbox.svelte";
	import SortableHeadDemo from "./sortable-head.svelte";
	import TableDemo from "./table.svelte";
	import TableRecipeDemo from "./table-recipe.svelte";
	import TableStateRowDemo from "./table-state-row.svelte";

	const demos: Partial<Record<string, Component>> = {
		"app-table-frame": AppTableFrameDemo,
		"bulk-action-bar": BulkActionBarDemo,
		"data-table": DataTableDemo,
		"index": IndexDemo,
		"row-checkbox": RowCheckboxDemo,
		"select-all-checkbox": SelectAllCheckboxDemo,
		"sortable-head": SortableHeadDemo,
		"table": TableDemo,
		"table-recipe": TableRecipeDemo,
		"table-state-row": TableStateRowDemo,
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
