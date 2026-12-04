<script lang="ts">
	import { fill } from "@hmziq/brand-core/strings";
	import { brandStrings } from "$brand/site.js";
	import type { Snippet } from "svelte";
	import ArrowUpRight from "@lucide/svelte/icons/arrow-up-right";
	import { dateLabel, dateTime, narrowReleases } from "@hmziq/brand-core/changelog";
	import { cn } from "$brand/utils.js";
	import Container from "$brand/blocks/site/container.svelte";
	import PageIntro from "$brand/blocks/site/page-intro.svelte";
	import BigNumbers from "$brand/blocks/site/big-numbers.svelte";
	import ButtonLink from "$brand/blocks/site/button-link.svelte";
	import PastReleases from "./past-releases.svelte";
	import ReleaseFilters from "./release-filters.svelte";
	import ReleasePicture from "./release-picture.svelte";
	import ReleaseTimeline from "./release-timeline.svelte";
	import type { SpotState } from "./types.js";
	import type { ReleaseTimelinePageProps } from "@hmziq/brand-core/props";

	const t = brandStrings();

	let {
		releases,
		title: heading,
		accent,
		lede: intro,
		numbers,
		filters = false,
		open = 4,
		spots,
		pictures = {},
		picture,
		links,
		search,
		bare = false,
		latest: showLatest = true,
		class: className,
	}: ReleaseTimelinePageProps & { picture?: Snippet<[v: string, spot: SpotState]>; class?: string } = $props();

	let kind = $state(t.topics.all);
	let query = $state("");
	let spot = $state<string | null>(null);
	let opened = $state<Record<string, boolean>>({});
	const box: SpotState = {
		get current() {
			return spot;
		},
		set current(v) {
			spot = v;
		},
	};

	const latest = $derived(releases[0]);
	const list = $derived(filters ? narrowReleases(releases, kind, query) : releases);
	const searching = $derived(query.trim().length > 0);
	const full = (v: string) => releases.find((r) => r.v === v);
	const folds = $derived(searching ? [] : list.slice(open));
	const allOpen = $derived(folds.length > 0 && folds.every((r) => opened[r.v]));
	const parts = $derived.by(() => {
		const text = heading ?? "";
		const at = accent ? text.indexOf(accent) : -1;
		return at < 0 || !accent ? [text, "", ""] : [text.slice(0, at), accent, text.slice(at + accent.length)];
	});
</script>

{#snippet top()}
	{#if heading !== undefined && !bare}
		<PageIntro class="max-w-3xl">
			{#snippet title()}{parts[0]}{#if parts[1]}<span class="text-primary">{parts[1]}</span>{/if}{parts[2]}{/snippet}
			{#snippet lede()}<span class="text-foreground/90">{intro}</span>{/snippet}
			{#if showLatest && latest}<p class="text-sm text-muted-foreground">{t.changelog.latest} <span class="font-mono font-semibold text-foreground">v{latest.v}</span> · <time datetime={dateTime(latest.date)}>{dateLabel(latest.date)}</time></p>{/if}
		</PageIntro>
	{/if}
	{#if numbers}<BigNumbers items={numbers} class={bare ? undefined : "mt-14 md:mt-20"} />{/if}
	{#if filters}
		<ReleaseFilters {releases} bind:kind bind:query {search} folds={folds.length} open={allOpen} onOpen={(v) => folds.forEach((r) => (opened[r.v] = v))} class={bare ? undefined : "mt-14 md:mt-16"} />
	{/if}
{/snippet}

{#snippet timeline()}
	<ReleaseTimeline releases={list} rail latest={latest?.v}>
		{#snippet item(r, i)}
			{@const folded = !searching && i >= open}
			{@const pic = folded || !picture ? undefined : pictures[r.v]}
			<div class={cn(pic && "grid items-start gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]")}>
				<div class="min-w-0">
					<PastReleases release={r} level={r.v === latest?.v ? 2 : 3} longDate fold={folded} bind:open={opened[r.v]} {spots} full={full(r.v)} bind:spot />
				</div>
				{#if pic && picture}
					<ReleasePicture tag={pic.tag} caption={pic.caption} drawing={pic.drawing} class="lg:sticky lg:top-24">
						{@render picture(r.v, box)}
					</ReleasePicture>
				{/if}
			</div>
		{/snippet}
	</ReleaseTimeline>
	{#if !list.length}
		<p class="text-lg text-foreground">{t.changelog.empty} “{query}”{kind !== t.topics.all ? ` ${fill(t.changelog.in, { kind })}` : ""}.</p>
	{/if}

	{#if links?.length}
		<div class="mt-16 flex flex-wrap gap-3 pl-9 md:mt-20 md:pl-12">
			{#each links as l, i (l.href + l.label)}
				<ButtonLink href={l.href} size="lg" variant={i ? "outline" : "default"} target={l.external ? "_blank" : undefined} rel={l.external ? "noopener" : undefined}>{l.label}{#if l.external}<ArrowUpRight class="lucide" />{/if}</ButtonLink>
			{/each}
		</div>
	{/if}
{/snippet}

{#if bare}
	<div data-slot="release-timeline-page" class={cn("flex flex-col gap-10", className)}>
		{@render top()}
		{@render timeline()}
	</div>
{:else}
	<div data-slot="release-timeline-page" class={cn("pt-14 pb-24 md:pt-20 md:pb-32", className)}>
		<Container size="wide">
			{@render top()}
		</Container>

		<Container size="wide" class={filters ? "mt-12" : "mt-14 md:mt-20"}>
			{@render timeline()}
		</Container>
	</div>
{/if}
