<script lang="ts">
	import type { DocsTitleProps } from "@hmziqrs/brand-core/props";
	import ChevronRight from "@lucide/svelte/icons/chevron-right";
	import { cn } from "$brand/utils.js";
	import Rings from "$brand/components/rings.svelte";

	let {
		title,
		lede,
		trail = [],
		seed,
		thin = false,
		class: className,
	}: DocsTitleProps & { class?: string } = $props();
</script>

<div data-slot="docs-title" class={cn("relative", className)}>
	{#if seed}
		<Rings seed={seed} {thin} aria-hidden="true" role={undefined} class="pointer-events-none absolute -top-10 -right-4 w-60 max-w-[40%] opacity-90" />
	{/if}
	<div class="relative">
		<h1 class="text-headline font-medium text-balance">{title}</h1>
		{#if lede}<p class="mt-4 max-w-[34rem] text-lede text-muted-foreground">{lede}</p>{/if}
		{#if trail.length > 0}
			<p class="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
				{#each trail as step, i (step)}
					{#if i > 0}<ChevronRight class="lucide size-4" />{/if}
					{step}
				{/each}
			</p>
		{/if}
	</div>
</div>
