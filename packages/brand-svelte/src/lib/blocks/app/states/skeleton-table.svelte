<script lang="ts">
	import type { SkeletonTableProps } from "@hmziqrs/brand-core/props";
	import { Skeleton } from "$brand/ui/skeleton/index.js";
	import { cn } from "$brand/brand-utils.js";

	let {
		rows = 5,
		columns = ["40%", "20%", "20%", "20%"],
		class: className,
		...rest
	}: SkeletonTableProps & { class?: string } = $props();

	const tracks = $derived(`grid-template-columns: ${columns.join(" ")}`);
	const cell = "min-w-0 px-2 first:ps-4 last:pe-4";
</script>

<div data-slot="skeleton-table" class={cn("overflow-hidden rounded-card border border-border", className)} aria-hidden="true" {...rest}>
	<div class="grid border-b border-border py-3" style={tracks}>
		{#each columns as _}
			<div class={cell}>
				<Skeleton class="h-4 w-full" />
			</div>
		{/each}
	</div>
	{#each Array.from({ length: rows }) as _}
		<div class="grid border-b border-border py-4 last:border-b-0" style={tracks}>
			{#each columns as _}
				<div class={cell}>
					<Skeleton class="h-4 w-full" />
				</div>
			{/each}
		</div>
	{/each}
</div>
