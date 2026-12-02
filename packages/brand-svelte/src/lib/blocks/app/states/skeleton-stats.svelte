<script lang="ts">
	import { Skeleton } from "$brand/ui/skeleton/index.js";
	import { cn } from "$brand/utils.js";

	let {
		count = 4,
		class: className,
	}: {
		count?: number;
		class?: string;
	} = $props();

	// Written out in full: Tailwind only sees class names that appear whole in source.
	const columns: Record<number, string> = {
		2: "sm:grid-cols-2",
		3: "sm:grid-cols-3",
		4: "sm:grid-cols-4",
	};
</script>

<div
	data-slot="skeleton-stats"
	class={cn("grid grid-cols-2 gap-3", columns[count] ?? columns[4], className)}
	aria-hidden="true"
>
	{#each Array.from({ length: count }) as _, i (i)}
		<div class="flex flex-col gap-2.5 rounded-xl border border-border px-4 py-4">
			<Skeleton class="h-5 w-24" />
			<Skeleton class="h-8 w-20" />
			<div class="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
				<Skeleton class="h-4 w-14" />
				<Skeleton class="h-4 w-20" />
			</div>
		</div>
	{/each}
</div>
