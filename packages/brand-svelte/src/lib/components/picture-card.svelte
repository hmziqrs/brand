<script lang="ts" module>
	export type { PictureItem } from "@hmziqrs/brand-core/data";
</script>

<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import type { PictureCardProps } from "@hmziqrs/brand-core/props";
	import type { Snippet } from "svelte";
	import ArrowRight from "@lucide/svelte/icons/arrow-right";
	import { cn } from "$brand/brand-utils.js";
	import { brandSite } from "$brand/site.js";
	import { mapSrcset } from "@hmziqrs/brand-core/paths";
	import { type } from "@hmziqrs/brand-core/recipes";
	import Glass from "./glass.svelte";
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
		more,
		loading = "lazy",
		fetchpriority,
		sizes,
		srcset,
		pictureClass,
		head,
		class: className,
		...rest
	}: Omit<HTMLAttributes<HTMLElement>, "class"> & PictureCardProps & { head?: Snippet; class?: string } = $props();

	const summary = $derived(summaryProp ?? dek);
	const imageSet = $derived(srcset ?? (image?.srcset ? mapSrcset(image.srcset, brandSite().link) : undefined));
	const hasPicture = $derived(Boolean(image || art));
	const imageSrc = $derived(image ? (typeof image.src === "string" ? brandSite().link(image.src) : image.src.src) : undefined);
	const imageWidth = $derived(image ? (image.width ?? (typeof image.src === "string" ? undefined : image.src.width)) : undefined);
	const imageHeight = $derived(image ? (image.height ?? (typeof image.src === "string" ? undefined : image.src.height)) : undefined);

	const titles = {
		md: type.item,
		lg: "text-xl font-medium text-balance",
		xl: type.section,
	};
	const summaries = {
		md: "line-clamp-3 text-body text-muted-foreground",
		lg: "max-w-[52ch] text-lede text-muted-foreground",
		xl: "max-w-[46ch] text-lede text-muted-foreground",
	};
	const titleClass = $derived(["text-foreground decoration-brand-ink underline-offset-4 group-hover:underline", head && "group-hover:decoration-1", titles[size]].filter(Boolean).join(" "));
</script>

<a
	{href}
	{...rest} data-slot="picture-card"
	data-size={size}
	data-line-art-host
	class={cn(
		"group flex min-w-0 flex-col gap-4 outline-none",
		!hasPicture && "rounded-card p-6 ring-1 ring-foreground/10 transition-shadow duration-300 hover:ring-foreground/25 focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none",
		className,
	)}
>
	{#if hasPicture}
		<span
			data-picture
			class={cn(
				"relative isolate block aspect-[16/10] overflow-hidden rounded-card bg-background ring-1 ring-foreground/10 transition-shadow duration-300 group-hover:ring-foreground/25 group-focus-visible:ring-3 group-focus-visible:ring-ring/50 motion-reduce:transition-none",
				size === "xl" && "sm:aspect-[2/1] lg:aspect-[5/2]",
				pictureClass,
			)}
		>
			{#if image}
				<img
					data-slot="themed-image"
					src={imageSrc}
					alt={image.alt}
					width={imageWidth}
					height={imageHeight}
					{loading}
					{fetchpriority}
					sizes={imageSet ? sizes : undefined}
					srcset={imageSet}
					decoding="async"
					class={cn("absolute inset-0 size-full object-cover", image.lineArt && "invert dark:invert-0")}
				/>
			{:else if art}
				<LineArt kind={art} />
			{/if}
			{#if tag && image}<Glass as="span" class="absolute bottom-3 start-3 rounded-pill px-2 py-1 text-xs font-medium shadow-none">{tag}</Glass>{:else if tag}<Tag class="absolute bottom-3 start-3">{tag}</Tag>{/if}
		</span>
	{/if}
	<span class={cn("flex min-w-0 flex-col", size === "xl" ? "gap-6" : "gap-3")}>
		{#if as === "h1"}
			<svelte:element this={as} class={titleClass}>{title}</svelte:element>
			{#if head}<span class="order-first">{@render head()}</span>{/if}
		{:else}
			{@render head?.()}
			<svelte:element this={as} class={titleClass}>{title}</svelte:element>
		{/if}
		{#if summary}<span class={summaries[size]}>{summary}</span>{/if}
		{#if meta}<span class="mt-auto text-sm text-muted-foreground">{meta}</span>{/if}
		{#if more}<span class="mt-2 inline-flex items-center gap-2 text-sm font-medium text-brand-ink">{more} <ArrowRight class="lucide size-4" /></span>{/if}
	</span>
</a>
