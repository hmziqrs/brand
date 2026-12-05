<script lang="ts">
	import { tick } from "svelte";
	import { cn } from "$brand/utils.js";
	import type { BulkActionBarProps } from "@hmziq/brand-core/props";

	let {
		count,
		total,
		allIds,
		onSelectAll,
		onClear,
		/** Destructive actions go through ConfirmAction. */
		actions,
		class: className,
	}: BulkActionBarProps & {
		onSelectAll?: () => void;
		onClear: () => void;
		actions: import("svelte").Snippet;
		class?: string;
	} = $props();

	let barRef = $state<HTMLElement>(null!);
	let clearRef = $state<HTMLButtonElement>(null!);

	async function selectAll() {
		onSelectAll?.();
		await tick();
		if (document.activeElement && !barRef.contains(document.activeElement)) clearRef?.focus();
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key !== "Escape" || count === 0) return;
		const focused = document.activeElement;
		if (!focused) return;
		if (barRef.contains(focused) || focused.closest('[data-slot="app-table-frame"]')) {
			event.preventDefault();
			onClear();
		}
	}
</script>

<svelte:window onkeydown={onKeydown} />

<div
	bind:this={barRef}
	data-slot="bulk-action-bar"
	data-total={total}
	data-all-ids={allIds?.join(",")}
	role="toolbar"
	aria-label="Actions for the selected rows"
	class={cn("flex min-h-14 flex-wrap items-center gap-2 rounded-card border border-border bg-muted px-3 py-2", className)}
>
	<p class="text-sm font-medium whitespace-nowrap" role="status">{count} selected</p>
	<!-- Choosing everything hides the "Select all" button, so the focus it held would fall out of the
	     bar; "Clear selection" takes it over.
	-->
	{#if total !== undefined}
		<button
			type="button"
			onclick={selectAll}
			hidden={count >= total}
			class="rounded-control text-sm whitespace-nowrap text-muted-foreground underline-offset-4 outline-none transition-colors hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
		>
			Select all {total}
		</button>
	{/if}
	<span class="flex flex-wrap items-center gap-2 sm:ml-auto">
		{@render actions()}
	</span>
	<button
		bind:this={clearRef}
		type="button"
		onclick={onClear}
		class="rounded-control text-sm whitespace-nowrap text-muted-foreground underline-offset-4 outline-none transition-colors hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
	>
		Clear selection
	</button>
</div>
