<script lang="ts">
	import { cn } from "$brand/utils.js";
	import Tag from "$brand/components/tag.svelte";
	import { brandSite } from "$brand/site.js";
	import type { PostMetaProps } from "@hmziq/brand-core/props";

	let {
		post,
		topicHref,
		link = true,
		tone,
		class: className,
	}: PostMetaProps & { class?: string } = $props();

	const site = brandSite();
	const href = $derived(post.topic && link ? (topicHref ?? site.topicHref)?.(post.topic) : undefined);
	const facts = $derived([site.date(post.date), post.readingTime, post.updated && `Updated ${site.date(post.updated)}`].filter(Boolean).join(" · "));
</script>

<p class={cn("relative flex flex-wrap items-center gap-3 text-sm text-muted-foreground", className)}>
	{#if post.topic}<Tag tone={tone?.(post.topic)} {href}>{post.topic}</Tag>{/if}
	<span>{facts}</span>
</p>
