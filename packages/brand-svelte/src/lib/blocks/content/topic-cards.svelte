<script lang="ts">
	import { brandSite, brandStrings } from "$brand/site.js";
	import { fill } from "@hmziq/brand-core/strings";
	import { type } from "@hmziq/brand-core/recipes";
	import { cn } from "$brand/utils.js";
	import Tag from "$brand/components/tag.svelte";
	import type { TopicShelf } from "./types.js";
	import type { TopicCardsProps } from "@hmziq/brand-core/props";

	const t = brandStrings().topics;
	const site = brandSite();

	let {
		items,
		value,
		onChange,
		tone,
		href,
		size = "md",
		all = t.all,
		class: className,
	}: TopicCardsProps & { onChange: (topic: string) => void; class?: string } = $props();

	const card = $derived(
		cn(
			"group flex flex-col rounded-xl text-left ring-1 ring-foreground/10 transition-shadow outline-none hover:ring-primary/50 focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:ring-primary/70 motion-reduce:transition-none",
			size === "sm" ? "gap-4 p-5" : "min-h-52 gap-5 p-6",
		),
	);
</script>

{#snippet body(s: TopicShelf)}
	<span class="flex items-center justify-between gap-3">
		<Tag tone={s.tone ?? tone?.(s.topic) ?? site.topicTone(s.topic)}>{site.topicLabel(s.topic)}</Tag>
		{#if !href}<span data-showing hidden={value !== s.topic} class={type.kicker}>{t.showing}</span>{/if}
	</span>
	<span class="mt-auto flex items-baseline gap-3">
		<span class={cn("font-medium text-foreground tabular-nums", size === "sm" ? "text-3xl" : "text-figure")}>{s.count}</span>
		<span class="text-sm text-muted-foreground">{s.count === 1 ? t.post : t.posts}{s.minutes === undefined ? "" : ` · ${fill(t.minutes, { minutes: s.minutes })}`}</span>
	</span>
	{#if s.latest}<span class="line-clamp-2 min-h-[2.6em] text-sm leading-[1.3] text-foreground/85">{fill(t.latestTitle, { title: s.latest })}</span>{/if}
{/snippet}

<div data-slot="topic-cards" data-mode={href ? "link" : "filter"} data-all={href ? undefined : all} data-value={href ? undefined : value} class={cn("grid gap-4", size === "sm" ? "sm:grid-cols-2 lg:grid-cols-3" : "md:grid-cols-3", className)}>
	{#each items as s (s.topic)}
		{#if href}
			<a href={href(s.topic)} data-topic={s.topic} class={cn(card, "no-underline")}>
				{@render body(s)}
			</a>
		{:else}
			<button type="button" data-topic={s.topic} aria-pressed={value === s.topic} onclick={() => onChange(value === s.topic ? all : s.topic)} class={card}>
				{@render body(s)}
			</button>
		{/if}
	{/each}
</div>
