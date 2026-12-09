<script lang="ts">
	import { cn } from "$brand/utils.js";
	import Tag from "$brand/components/tag.svelte";
	import { brandSite } from "$brand/site.js";
	import { isoDate } from "@hmziqrs/brand-core/format";
	import { type } from "@hmziqrs/brand-core/recipes";
	import type { DateInput } from "@hmziqrs/brand-core/vocabulary";
	import type { PostMetaProps } from "@hmziqrs/brand-core/props";

	let {
		post,
		topicHref,
		link = true,
		tone,
		class: className,
	}: PostMetaProps & { class?: string } = $props();

	const site = brandSite();
	const topic = $derived(post.topic);
	const topicTone = $derived(topic ? (post.tone ?? tone?.(topic) ?? site.topicTone(topic)) : undefined);
	const href = $derived(topic && link ? (topicHref ?? site.topicHref)?.(topic) : undefined);
	const when = (input: DateInput) => {
		const iso = isoDate(input);
		return { iso: /^\d{4}-\d{2}(-\d{2})?$/.test(iso) ? iso : undefined, text: site.date(input) };
	};
	const date = $derived(when(post.date));
	const updated = $derived(post.updated ? when(post.updated) : undefined);
</script>

<p data-slot="post-meta" class={cn("relative flex flex-wrap items-center gap-x-3 gap-y-2", type.small, className)}>
	{#if topic}<Tag tone={topicTone} {href}>{site.topicLabel(topic)}</Tag>{/if}
	<span>
		<time datetime={date.iso}>{date.text}</time>
		{#if post.readingTime}{` · ${post.readingTime}`}{/if}
		{#if updated}
			{" · Updated "}
			<time datetime={updated.iso}>{updated.text}</time>
		{/if}
	</span>
</p>
