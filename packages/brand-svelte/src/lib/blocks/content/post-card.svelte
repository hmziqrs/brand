<script lang="ts">
	import ArrowRight from "@lucide/svelte/icons/arrow-right";
	import { cn } from "$brand/utils.js";
	import { brandSite, brandStrings } from "$brand/site.js";
	import { type } from "@hmziq/brand-core/recipes";
	import OutlineCard from "$brand/blocks/site/outline-card.svelte";
	import CornerRings from "$brand/components/corner-rings.svelte";
	import PostMeta from "./post-meta.svelte";
	import type { PostCardProps } from "@hmziq/brand-core/props";

	const t = brandStrings();
	const site = brandSite();

	let {
		post,
		featured = false,
		as = "h2",
		more = t.post.read,
		tone,
		class: className,
	}: PostCardProps & { class?: string } = $props();

	const topicTone = $derived(post.topic !== undefined ? (post.tone ?? tone?.(post.topic) ?? site.topicTone(post.topic)) : undefined);
</script>

<article data-slot="post-card" data-post data-topic={post.topic} data-search={`${post.title} ${post.summary ?? ""}`.toLowerCase()} class={cn(featured && "mb-6", className)}>
	<OutlineCard href={post.href} class={cn("group", featured && "p-6 sm:p-10")}>
		{#if featured}<CornerRings seed={post.title} color={topicTone ? `var(--${topicTone})` : undefined} quiet class="w-[38%] [&_circle]:[stroke-width:0.5]" />{/if}
		<PostMeta post={post} {tone} link={false} />
		<svelte:element this={as} class={`relative text-foreground decoration-primary underline-offset-4 group-hover:underline ${featured ? `max-w-xl ${type.section}` : `leading-[1.35] ${type.item}`}`}>{post.title}</svelte:element>
		{#if post.summary}
			<p class={cn("relative", featured ? "max-w-[34rem] text-base leading-relaxed text-muted-foreground" : "text-sm leading-relaxed text-muted-foreground")}>{post.summary}</p>
		{/if}
		<span class="relative mt-auto inline-flex items-center gap-2 pt-2 text-sm font-medium text-primary">
			{more}
			<ArrowRight class="lucide size-3.75" />
		</span>
	</OutlineCard>
</article>
