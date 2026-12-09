<script lang="ts">
	import { cn } from "$brand/utils.js";
	import { type } from "@hmziqrs/brand-core/recipes";
	import IconTile from "$brand/components/icon-tile.svelte";
	import type { Snippet } from "svelte";
	import type { StatusPanelProps } from "@hmziqrs/brand-core/props";

	let {
		title,
		lede,
		tone,
		as = "h1",
		icon,
		actions,
		children,
		class: className,
	}: StatusPanelProps & {
		icon?: Snippet;
		actions?: Snippet;
		children?: Snippet;
		class?: string;
	} = $props();
</script>

<div data-slot="status-panel" class={cn("mx-auto flex w-full max-w-md flex-col items-center gap-6 text-center", className)}>
	{#if icon}
		<IconTile {tone} class="size-12 [&_svg:not([class*='size-'])]:size-6">{@render icon()}</IconTile>
	{/if}
	<div class="flex flex-col items-center gap-3">
		<svelte:element this={as} class={type.headline}>{title}</svelte:element>
		{#if lede}<p class={cn(type.lede, "text-pretty")}>{lede}</p>{/if}
	</div>
	{@render children?.()}
	{#if actions}<div class="flex flex-wrap justify-center gap-3 pt-2">{@render actions()}</div>{/if}
</div>
