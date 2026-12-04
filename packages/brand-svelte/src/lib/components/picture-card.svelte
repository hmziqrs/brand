<script lang="ts" module>
	import type { LineArtKind } from "@hmziq/brand-core/motion/line-art";

	export type PictureItem = {
		title: string;
		dek?: string;
		meta?: string;
		tag?: string;
		art: LineArtKind;
		href?: string;
		/** Must match one of the PictureGrid filter values. */
		group?: string;
	};
</script>

<script lang="ts">
	import type { PictureCardProps } from "@hmziq/brand-core/props";
	import type { Snippet } from "svelte";
	import ArrowRight from "@lucide/svelte/icons/arrow-right";
	import { cn } from "$brand/utils.js";
	import { brandSite } from "$brand/site.js";
	import LineArt from "./line-art.svelte";
	import Tag from "./tag.svelte";

	let {
		title,
		summary: summaryProp,
		dek,
		meta,
		tag,
		image,
		art,
		href = "#",
		as = "h3",
		size = "md",
		layout = "stack",
		picture = "start",
		more,
		loading = "lazy",
		head,
		class: className,
	}: PictureCardProps & { head?: Snippet; class?: string } = $props();

	const summary = $derived(summaryProp ?? dek);
	const hasPicture = $derived(Boolean(image || art));
	const row = $derived(size === "row");
	const split = $derived(layout === "split" && !row);
	const end = $derived(picture === "end");
	const imageSrc = $derived(image ? (typeof image.src === "string" ? brandSite().link(image.src) : image.src.src) : undefined);
	const imageWidth = $derived(image ? (image.width ?? (typeof image.src === "string" ? undefined : image.src.width)) : undefined);
	const imageHeight = $derived(image ? (image.height ?? (typeof image.src === "string" ? undefined : image.src.height)) : undefined);

	const titles = {
		md: "text-xl leading-snug tracking-[-0.015em]",
		row: "text-lg font-medium",
		lg: "text-[clamp(1.375rem,1.8vw,1.625rem)] leading-[1.15] tracking-[-0.02em]",
		xl: "text-[clamp(1.75rem,2.6vw,2.5rem)] leading-[1.1] tracking-[-0.03em]",
	};
	const deks = {
		md: "line-clamp-3 text-base leading-snug text-foreground/85",
		row: "line-clamp-2 text-sm leading-snug text-foreground/85",
		lg: "max-w-[52ch] text-lg leading-snug text-foreground/85",
		xl: "max-w-[40ch] text-xl leading-snug text-foreground",
	};
</script>

{#snippet words()}
	<svelte:element this={as} class={cn("font-medium text-balance text-foreground group-hover:underline group-hover:decoration-primary group-hover:underline-offset-4", head && "group-hover:decoration-1", titles[size])}>{title}</svelte:element>
	{#if summary}<span class={deks[size]}>{summary}</span>{/if}
	{#if meta}<span class="mt-auto text-sm text-foreground/75">{meta}</span>{/if}
	{#if more}<span class="mt-2 inline-flex items-center gap-2 text-sm font-medium text-primary">{more} <ArrowRight class="lucide size-4" /></span>{/if}
{/snippet}

<a
	{href}
	data-slot="picture-card"
	data-line-art-host
	class={cn(
		"group flex min-w-0 flex-col gap-4 outline-none",
		!hasPicture && "rounded-2xl p-6 ring-1 ring-foreground/10 transition-shadow duration-300 hover:ring-foreground/25 focus-visible:ring-3 focus-visible:ring-ring/60 motion-reduce:transition-none",
		split && (end ? "lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:items-center lg:gap-14" : "lg:grid lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-center lg:gap-14"),
		row && hasPicture && "grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-5 sm:grid-cols-[9rem_minmax(0,1fr)]",
		row && hasPicture && end && "grid-cols-[minmax(0,1fr)_7rem] sm:grid-cols-[minmax(0,1fr)_9rem]",
		className,
	)}
>
	{#if hasPicture}
		<span class={cn("relative isolate block aspect-[16/10] overflow-hidden ring-1 ring-foreground/10 transition-shadow duration-300 group-hover:ring-foreground/25 group-focus-visible:ring-3 group-focus-visible:ring-ring/60 motion-reduce:transition-none", size === "xl" ? "rounded-2xl" : "rounded-xl", (split || row) && end && "order-last")}>
			{#if image}
				<img
					data-slot="themed-image"
					src={imageSrc}
					alt={image.alt}
					width={imageWidth}
					height={imageHeight}
					{loading}
					decoding="async"
					class={cn("absolute inset-0 size-full object-cover", image.lineArt && "invert dark:invert-0")}
				/>
			{:else if art}
				<LineArt kind={art} />
			{/if}
			{#if tag}<Tag class="absolute bottom-3 left-3">{tag}</Tag>{/if}
		</span>
	{/if}
	{#if head}
		<span class={cn("flex min-w-0 flex-col", size === "xl" ? "gap-5" : "gap-3")}>
			{@render head()}
			{@render words()}
		</span>
	{:else}
		{@render words()}
	{/if}
</a>
