<script lang="ts">
	import type { SortableHeadProps } from "@hmziqrs/brand-core/props";
	import ArrowDown from "@lucide/svelte/icons/arrow-down";
	import ArrowUp from "@lucide/svelte/icons/arrow-up";
	import ChevronsUpDown from "@lucide/svelte/icons/chevrons-up-down";
	import { Head } from "$brand/ui/table/index.js";
	import { cn } from "$brand/utils.js";
	import type { Snippet } from "svelte";

	let {
		label,
		sorted = false,
		href,
		leading,
		class: className,
		...rest
	}: SortableHeadProps & {
		leading?: Snippet;
		class?: string;
	} & Record<string, unknown> = $props();

	const ariaSort = $derived(sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : "none");
	const Icon = $derived(sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ChevronsUpDown);
</script>

<Head data-slot="sortable-head" aria-sort={ariaSort} class={cn("text-foreground", className)} {...rest}>
	<span class="flex items-center gap-3">
		{#if leading}
			{@render leading()}
		{/if}
		<a
			href={href}
			class="inline-flex items-center gap-1 rounded-control outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50"
		>
			{label}
			<Icon class="lucide size-4 text-muted-foreground" aria-hidden="true" />
		</a>
	</span>
</Head>
