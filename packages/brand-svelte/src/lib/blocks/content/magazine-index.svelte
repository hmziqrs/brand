<script lang="ts">
	import { fill } from "@hmziq/brand-core/strings";
	import { brandSite, brandStrings } from "$brand/site.js";
	import { type } from "@hmziq/brand-core/recipes";
	import { cn } from "$brand/utils.js";
	import { reducedMotion } from "@hmziq/brand-core/motion/canvas";
	import Container from "$brand/blocks/site/container.svelte";
	import EmptyNote from "$brand/blocks/site/empty-note.svelte";
	import TopicChips from "$brand/blocks/site/topic-chips.svelte";
	import PictureCard from "$brand/components/picture-card.svelte";
	import PostList from "./post-list.svelte";
	import PostMeta from "./post-meta.svelte";
	import TopicCards from "./topic-cards.svelte";
	import type { PostItem, TopicShelf, TopicTone } from "./types.js";
	import type { MagazineIndexProps } from "@hmziq/brand-core/props";

	const t = brandStrings();
	const site = brandSite();

	let {
		/** Newest first. */
		posts,
		lead,
		topics,
		tone,
		title,
		accent,
		lede,
		class: className,
	}: MagazineIndexProps & { posts: PostItem[]; tone?: TopicTone; class?: string } = $props();

	const uid = $props.id();
	let topic = $state(t.topics.all);

	const start = $derived(posts.find((p) => p.title === lead));
	const groups = $derived(
		[t.topics.all, ...topics].map((name) => {
			const list = name === t.topics.all ? posts.filter((p) => p !== start) : posts.filter((p) => p.topic === name);
			return {
				topic: name,
				list,
				big: list.slice(0, 2),
				mid: list.slice(2, 5),
				tail: list.slice(5).map((p) => ({ ...p, updated: undefined, number: p.number ?? posts.length - posts.indexOf(p) })),
			};
		}),
	);
	const shelf: TopicShelf[] = $derived(
		topics.map((t) => {
			const mine = posts.filter((p) => p.topic === t);
			return { topic: t, count: mine.length, minutes: mine.reduce((sum, p) => sum + (p.minutes ?? 0), 0), latest: mine[0]?.title };
		}),
	);
	const parts = $derived.by(() => {
		const at = accent ? title.indexOf(accent) : -1;
		if (!accent || at < 0) return { lead: title, hit: "", tail: "" };
		return { lead: title.slice(0, at), hit: accent, tail: title.slice(at + accent.length) };
	});

	const sectionTitle = `${type.section} text-foreground`;

	function pick(name: string) {
		topic = topic === name ? t.topics.all : name;
		document.getElementById(`${uid}-latest`)?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
	}
</script>

{#snippet card(p: PostItem, size: "md" | "lg")}
	<PictureCard title={p.title} dek={p.summary} art={p.art} href={p.href} as="h3" {size}>
		{#snippet head()}<PostMeta post={{ ...p, updated: undefined }} {tone} link={false} />{/snippet}
	</PictureCard>
{/snippet}

<div data-slot="magazine-index" class={cn("pb-28 md:pb-36", className)}>
	<Container size="wide" class="pt-12 md:pt-16">
		<h1 class={cn(type.display, "text-foreground")}>{parts.lead}{#if parts.hit}<span class="text-primary">{parts.hit}</span>{/if}{parts.tail}</h1>
		{#if lede}<p class={cn("mt-6 md:mt-8", type.lede)}>{lede}</p>{/if}
	</Container>

	{#if start}
		<Container size="wide" class="mt-16 md:mt-24">
			<PictureCard title={start.title} dek={start.summary} art={start.art} href={start.href} as="h2" size="xl" layout="split" more={t.post.read} loading="eager">
				{#snippet head()}<span class={type.kicker}>{t.topics.startHere}</span><PostMeta post={start} {tone} link={false} />{/snippet}
			</PictureCard>
		</Container>
	{/if}

	<Container size="wide" class="mt-24 md:mt-32">
		<div id={`${uid}-latest`} class="flex scroll-mt-24 flex-wrap items-end justify-between gap-6 border-b border-border pb-6">
			<h2 class={sectionTitle}>{t.topics.latest}</h2>
			<TopicChips items={[t.topics.all, ...topics]} value={topic} onChange={(name) => (topic = name)} tone={(name) => (name === t.topics.all ? undefined : (tone?.(name) ?? site.topicTone(name)))} />
		</div>
		{#each groups as g (g.topic)}
			<div data-topic-group={g.topic} hidden={g.topic !== topic} class="contents">
				{#if g.list.length === 0}
					<EmptyNote>{fill(t.topics.empty, { topic: g.topic })}</EmptyNote>
				{/if}
				{#if g.big.length > 0}
					<div class="mt-10 grid gap-x-8 gap-y-14 md:mt-12 md:grid-cols-2">
						{#each g.big as p (p.title)}{@render card(p, "lg")}{/each}
					</div>
				{/if}
				{#if g.mid.length > 0}
					<div class="mt-16 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
						{#each g.mid as p (p.title)}{@render card(p, "md")}{/each}
					</div>
				{/if}
				{#if g.tail.length > 0}
					<div class="mt-20 md:mt-24">
						<div class="mb-6 flex items-baseline justify-between gap-4">
							<h2 class={sectionTitle}>{t.topics.furtherBack}</h2>
							<span class={cn("hidden md:inline", type.small)}>{t.topics.furtherBackHint}</span>
						</div>
						<PostList posts={g.tail} variant="rows" {tone} />
					</div>
				{/if}
			</div>
		{/each}
	</Container>

	<Container size="wide" class="mt-24 md:mt-32">
		<div class="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
			<h2 class={sectionTitle}>{t.topics.shelf}</h2>
			<p class={cn("max-w-[36ch]", type.lede)}>{t.topics.shelfLede}</p>
		</div>
		<TopicCards items={shelf} value={topic} onChange={pick} {tone} class="mt-10" />
	</Container>
</div>
