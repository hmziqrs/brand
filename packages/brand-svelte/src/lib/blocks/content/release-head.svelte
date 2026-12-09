<script lang="ts">
	import type { ReleaseHeadProps } from "@hmziqrs/brand-core/props";
	import { cn } from "$brand/utils.js";
	import { dateLabel, dateTime } from "@hmziqrs/brand-core/changelog";
	import KindTag from "./kind-tag.svelte";
	import type { Release } from "./types.js";

	let {
		release,
		level = 3,
		longDate = false,
		class: className,
	}: ReleaseHeadProps & { release: Release; class?: string } = $props();
</script>

<div data-slot="release-head" class={cn("flex flex-wrap items-baseline gap-x-4 gap-y-2", className)}>
	{#if level === 2}
		<h2 class="text-lg font-medium tabular-nums">v{release.v}</h2>
	{:else}
		<h3 class="text-lg font-medium tabular-nums">v{release.v}</h3>
	{/if}
	<span class="text-sm text-muted-foreground">{#if longDate}<time datetime={dateTime(release.date)}>{dateLabel(release.date)}</time>{:else}{release.date}{/if}</span>
	<span class="inline-flex flex-wrap gap-2">
		{#each release.groups as [kind, items] (kind)}
			<KindTag {kind} count={items.length} />
		{/each}
	</span>
</div>
