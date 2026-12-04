<script lang="ts">
	import ArrowRight from "@lucide/svelte/icons/arrow-right";
	import { cn } from "$brand/utils.js";
	import { brandStrings } from "$brand/site.js";
	import OutlineCard from "$brand/blocks/site/outline-card.svelte";
	import CornerRings from "$brand/components/corner-rings.svelte";
	import PostMeta from "./post-meta.svelte";
	import type { PostCardProps } from "@hmziq/brand-core/props";

	const t = brandStrings();

	let {
		post,
		featured = false,
		as = "h2",
		more = t.post.read,
		tone,
		class: className,
	}: PostCardProps & { class?: string } = $props();

	const topicTone = $derived(post.topic !== undefined ? tone?.(post.topic) : undefined);
</script>

<article data-post data-topic={post.topic} class={cn(featured && "mb-6", className)}>
	<OutlineCard href={post.href} class={cn(featured && "p-6 sm:p-10")}>
		{#if featured}<CornerRings seed={post.title} color={topicTone ? `var(--${topicTone})` : undefined} quiet class="w-[38%] [&_circle]:[stroke-width:0.5]" />{/if}
		<PostMeta post={post} {tone} link={false} />
		<svelte:element this={as} class={cn("relative", featured ? "max-w-xl text-2xl leading-[1.15] font-medium tracking-[-0.03em] sm:text-4xl" : "text-lg leading-[1.35] font-medium")}>{post.title}</svelte:element>
		{#if post.summary}
			<p class={cn("relative", featured ? "max-w-[34rem] text-base leading-relaxed text-muted-foreground" : "text-sm leading-relaxed text-muted-foreground")}>{post.summary}</p>
		{/if}
		<span class="relative mt-auto inline-flex items-center gap-2 pt-2 text-sm font-medium text-primary">
			{more}
			<ArrowRight class="lucide size-3.75" />
		</span>
	</OutlineCard>
</article>
