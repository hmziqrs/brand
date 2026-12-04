<script lang="ts">
	import { brandStrings } from "$brand/site.js";
	import ArrowLeft from "@lucide/svelte/icons/arrow-left";
	import ArrowUpRight from "@lucide/svelte/icons/arrow-up-right";
	import { cn } from "$brand/utils.js";
	import Container from "$brand/blocks/site/container.svelte";
	import SummaryBox from "$brand/blocks/site/summary-box.svelte";
	import CodeBlock from "$brand/components/code-block.svelte";
	import PictureCard from "$brand/components/picture-card.svelte";
	import Byline from "./byline.svelte";
	import PostContents from "./post-contents.svelte";
	import PostHeader from "./post-header.svelte";
	import PostMeta from "./post-meta.svelte";
	import PullQuote from "./pull-quote.svelte";
	import ShareBar from "./share-bar.svelte";
	import type { PostItem, PostSection, TopicTone } from "./types.js";

	const t = brandStrings();

	let {
		post,
		tone,
		author,
		/** The link back to the posts, after the byline (nothing sits above the h1). */
		back,
		tagHref,
		intro,
		tldr,
		sections,
		/** Placed after block `after` of section `section`. */
		quote,
		url,
		related = [],
		relatedTitle = t.post.related,
		/** Phones: a round button at the bottom left whose ring fills as the post is read. */
		contents = "none",
		class: className,
	}: {
		post: PostItem;
		tone?: TopicTone;
		author?: { name: string; symbol: string; links?: { label: string; href: string }[] };
		back?: { label: string; href: string };
		tagHref?: (tag: string) => string;
		intro?: string;
		tldr?: string;
		sections: PostSection[];
		quote?: { text: string; section: string; after: number };
		url: string;
		related?: PostItem[];
		relatedTitle?: string;
		contents?: "none" | "float";
		class?: string;
	} = $props();

	const items = $derived(sections.map((s) => ({ id: s.id, label: s.title })));
	const para = "text-lg leading-[1.75] text-foreground";
</script>

<article data-slot="post-article" class={cn("pb-28 md:pb-36", className)}>
	<PostHeader
		layout="wide"
		title={post.title}
		summary={post.summary}
		date={post.date}
		readingTime={post.readingTime}
		updated={post.updated}
		topic={post.topic}
		{tone}
		author={author && { name: author.name, symbol: author.symbol }}
		tags={post.tags?.map((t) => ({ label: t, href: tagHref?.(t) }))}
		art={post.art}
		class="pt-10 md:pt-16"
	/>

	<Container size="wide">
		<div class={cn("lg:grid lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-x-16", post.art ? "mt-12 lg:mt-16" : "mt-14 border-t border-border pt-12 lg:mt-16 lg:pt-14")}>
			<aside class="hidden lg:block">
				<PostContents {items} variant="rail" class="sticky top-24" />
			</aside>
			<div class="max-w-[40rem] min-w-0">
				{#if contents === "float" && items.length > 1}<PostContents {items} variant="float" side="left" progress="[data-slot='post-article']" class="lg:hidden" />{/if}
				{#if intro}<p class={para}>{intro}</p>{/if}
				{#if tldr}<SummaryBox label="TL;DR" class="mt-8 text-base text-foreground">{tldr}</SummaryBox>{/if}
				{#each sections as s (s.id)}
					<h2 id={s.id} class="mt-14 scroll-mt-28 text-3xl leading-tight font-medium tracking-[-0.025em] text-balance text-foreground">{s.title}</h2>
					{#each s.blocks as b, i (i)}
						{#if b.kind === "p"}
							<p class={cn(para, "mt-5")}>{b.text}</p>
						{:else if b.kind === "list"}
							<ul class={cn(para, "mt-5 flex flex-col gap-2")}>
								{#each b.items as li (li)}<li class="flex gap-3"><span aria-hidden="true" class="mt-[0.7em] size-2 shrink-0 bg-primary"></span>{li}</li>{/each}
							</ul>
						{:else if b.kind === "code"}
							<CodeBlock code={b.text} lang={b.lang ?? "bash"} class="mt-6" />
						{:else}
							<ul class="mt-6 flex flex-col border-t border-border">
								{#each b.items as l (l.label)}
									<li class="border-b border-border">
										<a href={l.href} target="_blank" rel="noopener" class="group flex items-start gap-4 py-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
											<span class="min-w-0 flex-1 text-base leading-snug">
												<span class="font-medium text-foreground underline decoration-primary/50 underline-offset-4 group-hover:decoration-primary">{l.label}</span>
												<span class="text-foreground/85"> — {l.text}</span>
											</span>
											<ArrowUpRight class="lucide mt-1 size-4 shrink-0 text-primary" />
										</a>
									</li>
								{/each}
							</ul>
						{/if}
						{#if quote && s.id === quote.section && i === quote.after}<PullQuote variant="oxide" repeated class="my-10 lg:-mx-10">{quote.text}</PullQuote>{/if}
					{/each}
				{/each}
				<ShareBar {url} title={post.title} class="mt-16" />
				{#if author}
					<div class="mt-10 border-t border-border pt-8"><Byline name={author.name} symbol={author.symbol} links={author.links} /></div>
				{/if}
				{#if back}
					<p class="mt-10"><a href={back.href} class="inline-flex items-center gap-2 rounded-sm text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"><ArrowLeft class="lucide size-4" />{back.label}</a></p>
				{/if}
			</div>
		</div>
	</Container>

	{#if related.length}
		<Container size="wide" class="mt-24 md:mt-32">
			<h2 class="text-section font-medium text-foreground">{relatedTitle}</h2>
			<div class={cn("mt-10 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3", related.some((p) => p.art) ? "gap-y-14" : "gap-y-6")}>
				{#each related as p (p.title)}
					<PictureCard title={p.title} dek={p.summary} art={p.art} href={p.href} as="h3">
						{#snippet head()}<PostMeta post={{ ...p, updated: undefined }} {tone} />{/snippet}
					</PictureCard>
				{/each}
			</div>
		</Container>
	{/if}
</article>
