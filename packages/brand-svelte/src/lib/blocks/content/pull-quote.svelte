<script lang="ts">
	import type { PullQuoteProps } from "@hmziqrs/brand-core/props";
	import { cn } from "$brand/utils.js";
	import Marker from "$brand/components/marker.svelte";
	import * as recipes from "@hmziqrs/brand-core/recipes";

	let {
		variant = "margin",
		repeated = false,
		sign,
		class: className,
		children,
	}: PullQuoteProps & { class?: string; children: import("svelte").Snippet } = $props();

	const margins = {
		right: "xl:absolute xl:top-1.5 xl:-right-62 xl:mb-0 xl:w-50 xl:border-t xl:pt-4 xl:pl-0 xl:text-sm xl:before:static xl:before:mb-3 xl:before:block",
		left: "xl:absolute xl:top-1.5 xl:-left-62 xl:mb-0 xl:w-50 xl:border-t xl:pt-4 xl:pl-0 xl:text-sm xl:before:static xl:before:mb-3 xl:before:block",
	};
</script>

{#if variant === "margin" || variant === "left"}
	<span
		aria-hidden={repeated || undefined}
		class={cn(
			"relative mb-4 block pl-6 text-base font-medium",
			"before:absolute before:top-[0.45em] before:left-0 before:size-2.25 before:rounded-full before:border-[1.75px] before:border-primary",
			margins[variant === "margin" ? "right" : "left"],
			className,
		)}
	>
		{@render children()}
	</span>
{:else if variant === "ring"}
	<p aria-hidden={repeated || undefined} class={cn("relative pl-6 text-base font-medium", className)}>
		<Marker class="absolute top-[0.45em] left-0 size-2.25 text-brand-ink" />
		{@render children()}
	</p>
{:else if variant === "signed"}
	<figure aria-hidden={repeated || undefined} class={cn("border-l-2 border-primary pl-6", className)}>
		<blockquote class="text-base font-medium">
			{@render children()}
		</blockquote>
		{#if sign}<figcaption class={cn("mt-2", recipes.type.small)}>{sign}</figcaption>{/if}
	</figure>
{:else if variant === "oxide"}
	<figure aria-hidden={repeated || undefined} class={cn("rounded-card bg-primary px-6 py-8 text-primary-foreground sm:px-8", className)}>
		<blockquote class="text-section font-medium text-balance">{@render children()}</blockquote>
		<figcaption class={cn("mt-6 flex items-center gap-2", recipes.type.small, "font-medium text-primary-foreground/85")}><Marker class="size-2" />{sign ?? "From this post"}</figcaption>
	</figure>
{:else}
	<div aria-hidden={repeated || undefined} class={cn("rounded-card border border-primary/45 px-6 py-6", className)}>
		<p class="text-body font-medium">
			{@render children()}
		</p>
		{#if sign}<p class={cn("mt-2", recipes.type.small)}>{sign}</p>{/if}
	</div>
{/if}
