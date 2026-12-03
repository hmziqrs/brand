<script lang="ts">
	import { cn } from "$brand/utils.js";
	import { dateLabel, dateTime } from "@hmziq/brand-core/changelog";
	import Kicker from "$brand/blocks/site/kicker.svelte";
	import KindTag from "./kind-tag.svelte";
	import type { Release } from "./types.js";

	let {
		release,
		level = 3,
		longDate = false,
		class: className,
	}: {
		release: Release;
		level?: 2 | 3;
		/** Date text like "Nov 3, 2026". */
		longDate?: boolean;
		class?: string;
	} = $props();
</script>

<div data-slot="release-head" class={cn("flex flex-wrap items-baseline gap-x-4 gap-y-2", className)}>
	{#if level === 2}
		<h2 class="text-lg leading-[1.4] font-medium tabular-nums">v{release.v}</h2>
	{:else}
		<h3 class="text-lg leading-[1.4] font-medium tabular-nums">v{release.v}</h3>
	{/if}
	<Kicker>{#if longDate}<time datetime={dateTime(release.date)}>{dateLabel(release.date)}</time>{:else}{release.date}{/if}</Kicker>
	<span class="inline-flex flex-wrap gap-1.5">
		{#each release.groups as [kind, items] (kind)}
			<KindTag {kind} count={items.length} />
		{/each}
	</span>
</div>
