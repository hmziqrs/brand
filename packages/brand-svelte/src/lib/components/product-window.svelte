<script lang="ts">
	import { type } from "@hmziq/brand-core/recipes";
	import type { ProductWindowProps } from "@hmziq/brand-core/props";
	import type { Snippet } from "svelte";
	import { cn } from "$brand/utils.js";
	import ShaderMaterial from "./shader-material.svelte";
	import Glass from "./glass.svelte";

	let {
		preset = "chalk-dunes",
		panel = false,
		chrome = true,
		title = "",
		live = false,
		children,
		class: className,
	}: ProductWindowProps & { children: Snippet; class?: string } = $props();
</script>

<div data-slot="product-window" class={cn("relative isolate", panel && "overflow-hidden rounded-card p-3 sm:p-8", className)}>
	{#if panel}<ShaderMaterial {preset} rendering="image" animated={false} controls={false} sizes="(min-width: 1024px) 50vw, 100vw" class="absolute inset-0 -z-10 bg-transparent" />{/if}
	<Glass variant="frost" class="overflow-hidden rounded-overlay border border-background/25 shadow-overlay dark:border-foreground/25">
		{#if chrome}<div class="relative flex h-11 items-center border-b border-foreground/10 px-4">
			<span aria-hidden="true" class="flex gap-2">
				<i class="size-3 rounded-full bg-red"></i><i class="size-3 rounded-full bg-yellow-fill"></i><i class="size-3 rounded-full bg-green"></i>
			</span>
			<span class="absolute inset-x-24 truncate text-center font-mono text-sm text-foreground/70">{title}</span>
			{#if live}
				<span class={cn("ml-auto flex items-center gap-2", type.small)}><span class="size-2 rounded-full bg-primary animate-pulse motion-reduce:animate-none"></span>Live</span>
			{/if}
		</div>{/if}
		<div class={cn(chrome && "px-4 py-6 sm:px-6 sm:py-8")}>{@render children()}</div>
	</Glass>
</div>
