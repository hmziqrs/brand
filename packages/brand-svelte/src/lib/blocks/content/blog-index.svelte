<script lang="ts">
	import { brandSite, brandStrings } from "$brand/site.js";
	import type { Snippet } from "svelte";
	import { cn } from "$brand/utils.js";
	import Container from "$brand/blocks/site/container.svelte";
	import PageIntro from "$brand/blocks/site/page-intro.svelte";
	import SearchBox from "$brand/blocks/site/search-box.svelte";
	import TopicChips from "$brand/blocks/site/topic-chips.svelte";
	import PostList from "./post-list.svelte";
	import type { BlogIndexProps } from "@hmziq/brand-core/props";

	const t = brandStrings();
	const site = brandSite();
	const all = t.topics.all;

	let {
		posts,
		topics,
		tone,
		title,
		lede,
		search = t.topics.search,
		class: className,
	}: Omit<BlogIndexProps, "title" | "lede"> & { title?: Snippet | string; lede?: Snippet | string; class?: string } = $props();

	const toneOf = (topic: string) => tone?.(topic) ?? site.topicTone(topic);

	let topic = $state(all);
	let query = $state("");

	const list = $derived(
		posts.filter(
			(p) => (topic === all || p.topic === topic) && (!query.trim() || `${p.title} ${p.summary ?? ""} ${(p.tags ?? []).join(" ")}`.toLowerCase().includes(query.trim().toLowerCase())),
		),
	);
</script>

{#snippet headline()}{#if typeof title === "string"}{title}{:else if title}{@render title()}{/if}{/snippet}
{#snippet intro()}{#if typeof lede === "string"}{lede}{:else if lede}{@render lede()}{/if}{/snippet}

<section data-slot="blog-index" data-all={all} class={cn("pt-14 pb-28 md:pt-20 md:pb-36", className)}>
	<Container size="wide">
		<PageIntro title={typeof title === "string" ? title : headline} lede={typeof lede === "string" ? lede : lede ? intro : undefined} />
	</Container>
	<Container size="wide" class="mt-12">
		<div class="mb-7 flex flex-wrap items-center gap-3">
			<SearchBox label={search} value={query} onChange={(v) => (query = v)} class="w-auto min-w-64" />
			<TopicChips items={[all, ...topics]} value={topic} onChange={(v) => (topic = v)} tone={(k) => (k === all ? undefined : toneOf(k))} />
		</div>
		<PostList posts={list} {tone} promote />
	</Container>
</section>
