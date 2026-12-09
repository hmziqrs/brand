<script lang="ts">
	import ArrowLeft from "@lucide/svelte/icons/arrow-left";
	import ArrowRight from "@lucide/svelte/icons/arrow-right";
	import { cn } from "$brand/utils.js";
	import OutlineCard from "$brand/blocks/site/outline-card.svelte";
	import type { DocsPagerProps } from "@hmziqrs/brand-core/props";

	let { prev, next, class: className }: DocsPagerProps & { class?: string } = $props();
</script>

{#if prev || next}
	<nav aria-label="Previous and next" class={cn("grid grid-cols-2 gap-4", className)}>
		{#if prev}
			<OutlineCard href={prev.href} class="gap-2 px-6 py-6">
				{#snippet children()}
					<span class="inline-flex items-center gap-2 text-sm text-muted-foreground">
						<ArrowLeft class="lucide size-3.75" />
						Previous
					</span>
					<b class="font-medium">{prev.title}</b>
				{/snippet}
			</OutlineCard>
		{:else}
			<span aria-hidden="true"></span>
		{/if}
		{#if next}
			<OutlineCard href={next.href} class="items-end gap-2 px-6 py-6 text-right">
				{#snippet children()}
					<span class="inline-flex items-center gap-2 text-sm text-muted-foreground">
						Next
						<ArrowRight class="lucide size-3.75" />
					</span>
					<b class="font-medium">{next.title}</b>
				{/snippet}
			</OutlineCard>
		{:else}
			<span aria-hidden="true"></span>
		{/if}
	</nav>
{/if}
