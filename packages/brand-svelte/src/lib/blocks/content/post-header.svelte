<script lang="ts">
	import type { PostHeaderProps } from "@hmziq/brand-core/props";
	import type { LineArtKind } from "@hmziq/brand-core/motion/line-art";
	import { cn } from "$brand/utils.js";
	import { brandSite } from "$brand/site.js";
	import Container from "$brand/blocks/site/container.svelte";
	import Mark from "$brand/components/mark.svelte";
	import Tag from "$brand/components/tag.svelte";
	import LineArt from "$brand/components/line-art.svelte";
	import Byline from "./byline.svelte";
	import PostMeta from "./post-meta.svelte";
	import type { TopicTone } from "./types.js";

	let {
		title,
		lede: ledeProp,
		summary,
		date,
		updated,
		readingTime,
		minutes,
		topic,
		tone,
		topicHref,
		author: authorProp,
		tags = [],
		cover,
		art,
		width: widthProp,
		layout,
		align = "rail",
		back: _back,
		class: className,
	}: PostHeaderProps & { class?: string } = $props();

	const lede = $derived(ledeProp ?? summary);
	const width = $derived(widthProp ?? layout ?? "narrow");
	const wide = $derived(width === "wide");
	const rail = $derived(wide && align === "rail");
	const author = $derived(authorProp === false ? undefined : (authorProp ?? brandSite().author));
	const markSymbol = $derived(author?.symbol ?? (author ? author.name.slice(0, 1).toUpperCase() + author.name.slice(1, 2).toLowerCase() : ""));
	const postTone: TopicTone | undefined = $derived.by(() => {
		const value = tone;
		if (typeof value === "function") return value;
		return value === undefined ? undefined : () => value;
	});
	const meta = $derived({ title, date, readingTime, minutes, updated, topic });
	const coverSrc = $derived(cover ? (typeof cover.src === "string" ? brandSite().link(cover.src) : cover.src.src) : undefined);
	const coverWidth = $derived(cover ? (cover.width ?? (typeof cover.src === "string" ? 1200 : cover.src.width)) : undefined);
	const coverHeight = $derived(cover ? (cover.height ?? (typeof cover.src === "string" ? 675 : cover.src.height)) : undefined);
</script>

{#if wide}
	<Container size="wide" class={className}>
		<div class={cn(rail && "lg:grid lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-x-16")}>
			<div class={cn(rail && "lg:col-start-2")}>
				<h1 class="max-w-[22ch] text-headline font-medium text-balance text-foreground">{title}</h1>
				{#if lede}<p class="mt-5 max-w-[44ch] text-lg leading-snug text-foreground md:text-xl">{lede}</p>{/if}
				<PostMeta post={meta} tone={postTone} {topicHref} class="mt-6" />
				{#if author || tags.length}
					<div class="mt-9 flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
						{#if author}<Byline {author} socials={false} />{/if}
						{#if tags.length}
							<p class="flex flex-wrap gap-2">
								{#each tags as t (t.label)}<Tag href={t.href}>#{t.label}</Tag>{/each}
							</p>
						{/if}
					</div>
				{/if}
			</div>
		</div>
		{#if cover}
			<div class="relative mt-12 overflow-hidden rounded-2xl ring-1 ring-foreground/10 md:mt-16">
				<img src={coverSrc} alt={cover.alt} width={coverWidth} height={coverHeight} class={cn("block h-auto max-h-[38rem] w-full object-cover", cover.lineArt && "invert dark:invert-0")} />
			</div>
		{:else if art}
			<div class="relative mt-12 aspect-[16/10] overflow-hidden rounded-2xl ring-1 ring-foreground/10 sm:aspect-[2/1] md:mt-16 lg:aspect-[5/2]">
				<LineArt kind={art} fit />
			</div>
		{/if}
	</Container>
{:else}
	<Container size="narrow" class={className}>
		<div class="flex flex-col gap-4">
			<h1 class="text-headline font-medium text-balance">{title}</h1>
			{#if lede}<p class="max-w-[34rem] text-lg leading-relaxed text-muted-foreground">{lede}</p>{/if}
			<PostMeta post={meta} tone={postTone} {topicHref} />
			{#if author}
				<p class="mt-1 flex items-center gap-3 text-sm text-muted-foreground">
					<Mark symbol={markSymbol} size={28} />
					<span>
						Written by <b class="font-medium text-foreground">{author.name}</b>
					</span>
				</p>
			{/if}
		</div>
	</Container>

	{#if cover}
		<Container>
			<figure class="overflow-hidden rounded-xl border">
				<img src={coverSrc} alt={cover.alt} width={coverWidth} height={coverHeight} class={cn("block aspect-video h-auto w-full object-cover", cover.lineArt && "invert dark:invert-0")} />
			</figure>
		</Container>
	{/if}
{/if}
