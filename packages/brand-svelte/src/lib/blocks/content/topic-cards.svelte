<script lang="ts">
	import { brandStrings } from "$brand/site.js";
	import { type } from "@hmziq/brand-core/recipes";
	import { cn } from "$brand/utils.js";
	import Tag from "$brand/components/tag.svelte";
	import type { TopicShelf } from "./types.js";
	import type { TopicCardsProps } from "@hmziq/brand-core/props";

	const t = brandStrings();

	let {
		items,
		value,
		onChange,
		tone,
		href,
		size = "md",
		all = t.topics.all,
		class: className,
	}: TopicCardsProps & { onChange: (topic: string) => void; class?: string } = $props();

	const card = $derived(
		cn(
			"group flex flex-col rounded-2xl text-left ring-1 ring-foreground/10 transition-shadow outline-none hover:ring-primary/50 focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:ring-primary/70 motion-reduce:transition-none",
			size === "sm" ? "gap-4 p-5" : "min-h-52 gap-5 p-6",
		),
	);
</script>

{#snippet body(s: TopicShelf)}
	<span class="flex items-center justify-between gap-3">
		<Tag tone={tone?.(s.topic)}>{s.topic}</Tag>
		{#if !href && value === s.topic}<span class={type.kicker}>{t.topics.showing}</span>{/if}
	</span>
	<span class="mt-auto flex items-baseline gap-3">
		<span class={cn("font-medium text-foreground tabular-nums", size === "sm" ? "text-3xl" : "text-figure")}>{s.count}</span>
		<span class="text-sm text-foreground/75">{s.count === 1 ? "post" : "posts"}{s.minutes === undefined ? "" : ` · ${s.minutes} min of reading`}</span>
	</span>
	{#if s.latest}<span class="line-clamp-2 min-h-[2.6em] text-sm leading-[1.3] text-foreground/85">{t.topics.latest}: {s.latest}</span>{/if}
{/snippet}

<div data-slot="topic-cards" class={cn("grid gap-4", size === "sm" ? "sm:grid-cols-2 lg:grid-cols-3" : "md:grid-cols-3", className)}>
	{#each items as s (s.topic)}
		{#if href}
			<a href={href(s.topic)} data-topic={s.topic} class={cn(card, "no-underline")}>
				{@render body(s)}
			</a>
		{:else}
			<button type="button" aria-pressed={value === s.topic} onclick={() => onChange(value === s.topic ? all : s.topic)} class={card}>
				{@render body(s)}
			</button>
		{/if}
	{/each}
</div>
