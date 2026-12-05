<script lang="ts">
	import * as recipes from "@hmziq/brand-core/recipes";
	import { focusRing, type } from "@hmziq/brand-core/recipes";
	import type { SectionHeadProps } from "@hmziq/brand-core/props";
	import type { Snippet } from "svelte";
	import { cn } from "$brand/utils.js";
	import ArrowRight from "@lucide/svelte/icons/arrow-right";
	import ArrowUpRight from "@lucide/svelte/icons/arrow-up-right";

	let {
		kicker,
		title,
		accent,
		lede,
		size = "lg",
		layout = "split",
		as,
		id,
		more,
		aside,
		titleClass,
		class: className,
	}: SectionHeadProps & {
		aside?: Snippet;
		class?: string;
	} = $props();

	const Arrow = $derived(more?.external ? ArrowUpRight : ArrowRight);

	const parts = $derived.by(() => {
		const at = accent ? title.indexOf(accent) : -1;
		if (!accent || at < 0) return { lead: title, hit: "", tail: "" };
		return { lead: title.slice(0, at), hit: accent, tail: title.slice(at + accent.length) };
	});
</script>

<div
	data-slot="section-head"
	class={cn(
		"grid gap-6",
		layout === "split" && "lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-end lg:gap-12",
		layout === "center" && "justify-items-center text-center",
		className,
	)}
>
	<div class={cn("flex min-w-0 flex-col gap-4", layout === "center" && "items-center")}>
		{#if kicker}<p class={type.kicker}>{kicker}</p>{/if}
		<svelte:element
			this={as ?? (size === "lg" ? "h2" : "h3")}
			{id}
			class={cn(
				size === "lg" ? recipes.type.section : "text-xl font-medium text-balance",
				layout === "center" && "max-w-[18ch]",
				titleClass,
			)}
		>
			{parts.lead}{#if parts.hit}<span class="text-primary">{parts.hit}</span>{/if}{parts.tail}
		</svelte:element>
		{#if lede && layout !== "split"}<p class={cn(recipes.type.lede, "max-w-[46ch]")}>{lede}</p>{/if}
	</div>
	{#if (lede && layout === "split") || aside || more}
		<div class={cn("flex min-w-0 flex-col items-start gap-6", layout === "split" && "lg:items-end lg:justify-self-end", layout === "center" && "items-center")}>
			{#if lede && layout === "split"}<p class={cn(recipes.type.lede, "max-w-[46ch]")}>{lede}</p>{/if}
			{@render aside?.()}
			{#if more}
				<a
					href={more.href}
					target={more.external ? "_blank" : undefined}
					rel={more.external ? "noopener noreferrer" : undefined}
					data-slot="section-head-more"
					class={cn("inline-flex items-center gap-2 rounded-control text-sm font-medium text-primary underline-offset-4 hover:underline", focusRing)}
				>
					{more.label}
					<Arrow class="size-4" aria-hidden="true" />
				</a>
			{/if}
		</div>
	{/if}
</div>
