<script lang="ts">
	import type { SkeletonDetailsProps } from "@hmziq/brand-core/props";
	import { Skeleton } from "$brand/ui/skeleton/index.js";
	import { cn } from "$brand/utils.js";

	let {
		rows = 4,
		class: className,
	}: SkeletonDetailsProps & { class?: string } = $props();
</script>

<div data-slot="skeleton-details" class={cn("flex flex-col divide-y divide-border", className)} aria-hidden="true">
	{#each Array.from({ length: rows }) as _}
		<!-- DetailList's own row classes, so the skeleton stacks below `sm` exactly where the real rows will.
		-->
		<div class="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
			<Skeleton class="h-5 w-40 shrink-0" />
			<Skeleton class="h-5 w-44" />
		</div>
	{/each}
</div>
