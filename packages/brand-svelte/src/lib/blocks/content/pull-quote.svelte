<script lang="ts">
	import { cn } from "$brand/utils.js";
	import Marker from "$brand/components/marker.svelte";

	let {
		variant = "margin",
		/** The quote repeats a line from the text, so screen readers skip it. */
		repeated = false,
		/** For `signed` and `tldr`: who said it, e.g. "the lab's README". For `oxide`: the caption, From this post when left out. */
		sign,
		class: className,
		children,
	}: { variant?: "margin" | "left" | "ring" | "signed" | "tldr" | "oxide"; repeated?: boolean; sign?: string; class?: string; children: import("svelte").Snippet } = $props();

	const margins = {
		right: "xl:absolute xl:top-1.5 xl:-right-62 xl:mb-0 xl:w-50 xl:border-t xl:pt-3.5 xl:pl-0 xl:text-[0.95rem] xl:before:static xl:before:mb-2.5 xl:before:block",
		left: "xl:absolute xl:top-1.5 xl:-left-62 xl:mb-0 xl:w-50 xl:border-t xl:pt-3.5 xl:pl-0 xl:text-[0.95rem] xl:before:static xl:before:mb-2.5 xl:before:block",
	};
</script>

{#if variant === "margin" || variant === "left"}
	<span
		aria-hidden={repeated || undefined}
		class={cn(
			"relative mb-4 block pl-5 text-[1.0625rem] leading-normal font-medium",
			"before:absolute before:top-[0.45em] before:left-0 before:size-2.25 before:rounded-full before:border-[1.75px] before:border-primary",
			margins[variant === "margin" ? "right" : "left"],
			className,
		)}
	>
		{@render children()}
	</span>
{:else if variant === "ring"}
	<p aria-hidden={repeated || undefined} class={cn("relative pl-5 text-[1.0625rem] leading-normal font-medium", className)}>
		<Marker class="absolute top-[0.45em] left-0 size-2.25 text-primary" />
		{@render children()}
	</p>
{:else if variant === "signed"}
	<figure aria-hidden={repeated || undefined} class={cn("border-l-2 border-primary pl-5", className)}>
		<blockquote class="text-[1.0625rem] leading-normal font-medium">
			{@render children()}
		</blockquote>
		{#if sign}<figcaption class="mt-2 text-[0.8125rem] text-muted-foreground">— {sign}</figcaption>{/if}
	</figure>
{:else if variant === "oxide"}
	<figure aria-hidden={repeated || undefined} class={cn("rounded-2xl bg-primary px-6 py-7 text-primary-foreground sm:px-9 sm:py-9", className)}>
		<blockquote class="text-[clamp(1.5rem,2.6vw,2.15rem)] leading-[1.12] font-medium tracking-[-0.03em] text-balance">{@render children()}</blockquote>
		<figcaption class="mt-5 flex items-center gap-2 font-mono text-[11px] tracking-[0.14em] uppercase"><i class="size-1.5 bg-current"></i>{sign ?? "From this post"}</figcaption>
	</figure>
{:else}
	<div aria-hidden={repeated || undefined} class={cn("rounded-xl border border-primary/45 px-5 py-4.5", className)}>
		<p class="leading-[1.7] font-medium">
			{@render children()}
		</p>
		{#if sign}<p class="mt-1.5 text-[0.8125rem] text-muted-foreground">— {sign}</p>{/if}
	</div>
{/if}
