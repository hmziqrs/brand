<script lang="ts">
	import type { SkeletonTableProps } from "@hmziq/brand-core/props";
	import { Skeleton } from "$brand/ui/skeleton/index.js";
	import { cn } from "$brand/utils.js";

	let {
		rows = 5,
		columns = ["40%", "20%", "20%", "20%"],
		class: className,
	}: SkeletonTableProps & { class?: string } = $props();

	// Widths come as data, so they go inline: no class names are built at render time
	// for Tailwind to miss.
	const tracks = $derived(`grid-template-columns: ${columns.join(" ")}`);
</script>

<div data-slot="skeleton-table" class={cn("overflow-hidden rounded-card border border-border", className)} aria-hidden="true">
	<div class="grid gap-4 border-b border-border px-4 py-3" style={tracks}>
		{#each columns as _}
			<Skeleton class="h-4" />
		{/each}
	</div>
	{#each Array.from({ length: rows }) as _}
		<div class="grid gap-4 border-b border-border px-4 py-4 last:border-b-0" style={tracks}>
			{#each columns as _}
				<Skeleton class="h-4" />
			{/each}
		</div>
	{/each}
</div>
