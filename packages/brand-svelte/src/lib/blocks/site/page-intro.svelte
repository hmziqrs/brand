<script lang="ts">
	import { cn } from "$brand/utils.js";
	import { type } from "@hmziq/brand-core/recipes";
	import AccentTitle from "$brand/blocks/sections/accent-title.svelte";
	import type { Snippet } from "svelte";
	import type { PageIntroProps } from "@hmziq/brand-core/props";

	let {
		title,
		accent,
		lede,
		note,
		size = "title",
		children,
		class: className,
	}: Omit<PageIntroProps, "title" | "lede"> & {
		title?: Snippet | string;
		lede?: Snippet | string;
		children?: Snippet;
		class?: string;
	} = $props();
</script>

<div data-slot="page-intro" class={cn("flex max-w-[46rem] flex-col gap-6", className)}>
	{#if typeof title === "string"}
		<AccentTitle as="h1" {title} {accent} class={type[size]} />
	{:else}
		<h1 class={type[size]}>{@render title?.()}</h1>
	{/if}
	{#if typeof lede === "string"}
		{#if lede}<p class={type.lede}>{lede}</p>{/if}
	{:else if lede}
		<p class="max-w-[34rem] text-lg leading-relaxed text-muted-foreground">{@render lede()}</p>
	{/if}
	{#if note}<p data-slot="page-intro-note" class={type.small}>{note}</p>{/if}
	{@render children?.()}
</div>
