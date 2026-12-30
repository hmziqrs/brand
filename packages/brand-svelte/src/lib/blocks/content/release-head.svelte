<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import type { ReleaseHeadProps } from "@hmziqrs/brand-core/props";
	import { brandkit_kit_changelog_breaking } from "$paraglide/messages/brandkit_kit_changelog_breaking.js";
	import { cn } from "$brand/brand-utils.js";
	import { breakingCount, dateTime, KIND_TONE } from "@hmziqrs/brand-core/changelog";
	import { formatDate } from "@hmziqrs/brand-core/i18n/format";
	import { brandLocale } from "$brand/i18n.js";
	import Tag from "$brand/components/tag.svelte";
	import { changeKindLabel } from "@hmziqrs/brand-core/i18n/words";
	import type { Release } from "./types.js";

	let {
		release,
		level = 3,
		longDate = false,
		anchor = false,
		labels,
		class: className, ...rest
	}: Omit<HTMLAttributes<HTMLElement>, "class"> & ReleaseHeadProps & { release: Release; class?: string } = $props();

	const locale = brandLocale();
	const breakingLabel = $derived(labels?.breaking ?? brandkit_kit_changelog_breaking());
	const breaking = $derived(breakingCount(release));
	const versionId = $derived(anchor ? `v${release.v}` : undefined);
</script>

{#snippet version()}
	{#if anchor}<a href={`#v${release.v}`} class="hover:underline decoration-brand-ink/60 decoration-1 underline-offset-4"><bdi>v{release.v}</bdi></a>{:else}<bdi>v{release.v}</bdi>{/if}
{/snippet}

<div {...rest} id={versionId} data-slot="release-head" class={cn("flex flex-wrap items-baseline gap-x-4 gap-y-2", anchor && "scroll-mt-[calc(var(--nav-h,0px)+2rem)]", className)}>
	{#if level === 2}
		<h2 class="text-lg font-medium tabular-nums">{@render version()}</h2>
	{:else}
		<h3 class="text-lg font-medium tabular-nums">{@render version()}</h3>
	{/if}
	<span class="text-sm text-muted-foreground">{#if longDate}<bdi><time datetime={dateTime(release.date)}>{formatDate(release.date, locale)}</time></bdi>{:else}{release.date}{/if}</span>
	<span class="inline-flex flex-wrap gap-2">
		{#if breaking > 0}
			<span data-head-breaking class="contents">
				<Tag tone="red" variant="outline" data-kind="breaking">{breakingLabel}{` ${breaking}`}</Tag>
			</span>
		{/if}
		{#each release.groups as [kind, items] (kind)}
			<span data-head-kind={kind} class="contents">
				<Tag tone={KIND_TONE[kind]} data-kind={kind}>{changeKindLabel(kind, locale)}{` ${items.length}`}</Tag>
			</span>
		{/each}
	</span>
</div>
