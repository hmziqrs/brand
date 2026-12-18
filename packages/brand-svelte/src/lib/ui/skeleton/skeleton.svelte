<script lang="ts">
	import { cn, type WithElementRef, type WithoutChildren } from "$brand/brand-utils.js";
	import { Row } from "$brand/ui/table/index.js";
	import type { SkeletonProps } from "@hmziqrs/brand-core/props";
	import type { HTMLAttributes } from "svelte/elements";

	let {
		ref = $bindable(null),
		class: className,
		shape,
		lines = 3,
		rows,
		columns = ["40%", "20%", "20%", "20%"],
		count = 4,
		...restProps
	}: WithoutChildren<WithElementRef<HTMLAttributes<HTMLDivElement>>> & SkeletonProps = $props();

	const barClass = "bg-muted rounded-control animate-pulse motion-reduce:animate-none";
	const slots = {
		text: "skeleton-text",
		table: "skeleton-table",
		stats: "skeleton-stats",
		details: "skeleton-details",
		"table-rows": "table-skeleton-rows",
	} as const;
	const shapeClass = {
		text: "flex flex-col gap-3",
		table: "overflow-hidden rounded-card border border-border",
		stats: "grid grid-cols-2 gap-3",
		details: "flex flex-col divide-y divide-border",
	} as const;
	const statsColumns: Record<number, string> = {
		2: "sm:grid-cols-2",
		3: "sm:grid-cols-3",
		4: "sm:grid-cols-4",
	};
	const cell = "min-w-0 px-2 first:ps-4 last:pe-4";
	const tracks = $derived(`grid-template-columns: ${columns.join(" ")}`);
	const bodyRows = $derived(Array.from({ length: rows ?? (shape === "details" ? 4 : 5) }));
</script>

{#snippet block(extra: string)}
	<div data-slot="skeleton" class={cn(barClass, extra)}></div>
{/snippet}

{#if shape === "table-rows"}
	{#each bodyRows as _, row (row)}
		<Row data-slot={slots["table-rows"]} class={className} aria-hidden="true" {...restProps}>
			{#each columns as width, column (column)}
				<td style="width: {width}" class="px-4 py-4">
					{@render block("h-4 w-full")}
				</td>
			{/each}
		</Row>
	{/each}
{:else if shape === "text"}
	<div bind:this={ref} data-slot={slots.text} class={cn(shapeClass.text, className)} aria-hidden="true" {...restProps}>
		{#each Array.from({ length: lines }) as _, at}
			{@render block(cn("h-4", at === lines - 1 && lines > 1 ? "w-2/3" : "w-full"))}
		{/each}
	</div>
{:else if shape === "table"}
	<div bind:this={ref} data-slot={slots.table} class={cn(shapeClass.table, className)} aria-hidden="true" {...restProps}>
		<div class="grid border-b border-border py-3" style={tracks}>
			{#each columns as _}
				<div class={cell}>
					{@render block("h-4 w-full")}
				</div>
			{/each}
		</div>
		{#each bodyRows as _}
			<div class="grid border-b border-border py-4 last:border-b-0" style={tracks}>
				{#each columns as _}
					<div class={cell}>
						{@render block("h-4 w-full")}
					</div>
				{/each}
			</div>
		{/each}
	</div>
{:else if shape === "stats"}
	<div bind:this={ref} data-slot={slots.stats} class={cn(shapeClass.stats, statsColumns[count] ?? statsColumns[4], className)} aria-hidden="true" {...restProps}>
		{#each Array.from({ length: count }) as _, i (i)}
			<div class="flex flex-col gap-3 rounded-card border border-border px-4 py-4">
				{@render block("h-5 w-24")}
				{@render block("h-8 w-20")}
				<div class="flex flex-wrap items-center gap-x-2 gap-y-1">
					{@render block("h-4 w-14")}
					{@render block("h-4 w-20")}
				</div>
			</div>
		{/each}
	</div>
{:else if shape === "details"}
	<div bind:this={ref} data-slot={slots.details} class={cn(shapeClass.details, className)} aria-hidden="true" {...restProps}>
		{#each bodyRows as _}
			<div class="flex items-center justify-between gap-6 py-4">
				{@render block("h-4 w-28 shrink-0")}
				{@render block("h-4 w-44")}
			</div>
		{/each}
	</div>
{:else}
	<div bind:this={ref} data-slot="skeleton" class={cn(barClass, className)} {...restProps}></div>
{/if}
