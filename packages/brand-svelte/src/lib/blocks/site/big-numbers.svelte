<script lang="ts">
	import { cn } from "$brand/utils.js";
	import type { BigNumbersProps } from "@hmziq/brand-core/props";

	let { items, class: className }: BigNumbersProps & { class?: string } = $props();
</script>

<ul class={cn("grid gap-8", items.length === 4 ? "grid-cols-2 md:grid-cols-4" : "sm:grid-cols-3", className)}>
	{#each items as [value, label] (label)}
		<li class="flex flex-col gap-2 border-t border-foreground pt-4">
			<span class="text-figure font-medium">{value}</span>
			<span class="text-sm text-muted-foreground">{label}</span>
		</li>
	{/each}
</ul>
