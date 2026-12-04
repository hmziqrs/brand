<script lang="ts">
	import { fill } from "@hmziq/brand-core/strings";
	import { brandStrings } from "$brand/site.js";
	import ChevronDown from "@lucide/svelte/icons/chevron-down";
	import ChevronUp from "@lucide/svelte/icons/chevron-up";
	import { changeCount, changeSegments, itemText, releaseSummary, spotFor, type ChangeSegment } from "@hmziq/brand-core/changelog";
	import { cn } from "$brand/utils.js";
	import InlineCode from "$brand/components/inline-code.svelte";
	import KindTag from "./kind-tag.svelte";
	import { nextCodeId } from "$brand/components/code-id.js";
	import type { ChangeItem } from "./types.js";
	import type { ReleaseNotesProps } from "@hmziq/brand-core/props";

	const t = brandStrings();

	let {
		release,
		variant = "grouped",
		spots,
		full,
		spot = $bindable(null),
		open = $bindable(false),
		class: className,
	}: ReleaseNotesProps & {
		spot?: string | null;
		open?: boolean;
		class?: string;
	} = $props();

	const dots = "absolute top-[0.6em] left-0 size-2 rounded-full border transition-colors motion-reduce:transition-none";
	const count = $derived(changeCount(release));

	let tab = $state(0);
	const id = nextCodeId();
	const short = $derived(releaseSummary(release));
	const partOf = (kind: string, item: ChangeItem) => spotFor(spots, full ?? release, kind, item);
	const summary = $derived(variant === "summary");
</script>

{#snippet words(segments: ChangeSegment[])}{#each segments as s, i (i)}{#if s.kind === "code"}<InlineCode>{s.value}</InlineCode>{:else if s.kind === "bold"}<strong class="font-semibold text-foreground">{@render words(s.inner ?? [])}</strong>{:else if s.kind === "link"}<a href={s.href} target="_blank" rel="noopener" class="font-medium text-foreground underline decoration-primary/60 decoration-1 underline-offset-4 hover:decoration-primary">{s.value}</a>{:else}{s.value}{/if}{/each}{/snippet}

{#snippet body(item: ChangeItem)}
	{@render words(changeSegments(itemText(item)))}
	{#if typeof item !== "string"}
		<ul class="mt-2 flex flex-col gap-1 border-l border-border pl-3 text-sm leading-relaxed text-foreground/85">
			{#each item.sub as line, k (k)}<li>{@render words(changeSegments(line))}</li>{/each}
		</ul>
	{/if}
{/snippet}

{#snippet change(kind: string, item: ChangeItem)}
	{@const part = partOf(kind, item)}
	<li
		data-change
		data-spot={part ?? undefined}
		class={cn("relative pl-4 text-sm leading-relaxed [overflow-wrap:anywhere]", part && "cursor-default")}
		onpointerenter={part ? () => (spot = part) : undefined}
		onpointerleave={part ? () => (spot = null) : undefined}
	>
		<i aria-hidden="true" class={cn(dots, part && spot === part ? "border-primary bg-primary" : "border-muted-foreground")}></i>
		{@render body(item)}
	</li>
{/snippet}

{#snippet rows(extra?: string)}
	{#each release.groups as [kind, items] (kind)}
		<div data-group={kind} class={cn("grid items-start gap-x-4 gap-y-2 md:grid-cols-[6rem_minmax(0,1fr)]", extra)}>
			<span class="pt-1">
				<KindTag {kind} />
			</span>
			<ul class="flex max-w-[46rem] min-w-0 flex-col gap-2">
				{#each items as item, i (i)}{@render change(kind, item)}{/each}
			</ul>
		</div>
	{/each}
{/snippet}

{#if variant === "grouped" || variant === "summary"}
	<div data-slot="release-notes" data-variant={variant} data-open={open || undefined} class={cn(summary ? "group/notes mt-3" : "group/notes mt-4 flex flex-col gap-4", className)}>
		<p data-release-summary hidden={!summary || open} class="max-w-[46rem] text-sm leading-relaxed text-foreground/80 [overflow-wrap:anywhere]">{short}</p>
		<div data-release-rest hidden={summary && !open} class="contents">
			{@render rows(summary ? "mt-4" : undefined)}
		</div>
		<button
			type="button"
			data-release-toggle
			data-hide={t.changelog.hide}
			data-show={t.changelog.showAll}
			hidden={!summary}
			aria-expanded={open ? "true" : "false"}
			onclick={() => (open = !open)}
			class="mt-4 inline-flex items-center gap-2 rounded-full border py-2 pr-3 pl-2 text-sm font-medium transition-colors outline-none hover:border-primary/55 focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none"
		>
			<span data-icon="down" hidden={open} class="contents"><ChevronDown class="lucide size-4" /></span>
			<span data-icon="up" hidden={!open} class="contents"><ChevronUp class="lucide size-4" /></span>
			<span data-label>{open ? t.changelog.hide : fill(t.changelog.showAll, { count, s: count === 1 ? "" : "s" })}</span>
		</button>
	</div>
{:else if variant === "tagged"}
	<ul data-slot="release-notes" data-variant={variant} class={cn("mt-4 flex max-w-[46rem] flex-col gap-2", className)}>
		{#each release.groups as [kind, items] (kind)}
			{#each items as item, i (i)}
				<li class="relative grid items-start gap-x-3 gap-y-1 pl-4 text-sm leading-relaxed [overflow-wrap:anywhere] md:grid-cols-[auto_minmax(0,1fr)]">
					<i aria-hidden="true" class={cn(dots, "border-muted-foreground")}></i>
					<span class="justify-self-start">
						<KindTag {kind} />
					</span>
					<span class="min-w-0">{@render body(item)}</span>
				</li>
			{/each}
		{/each}
	</ul>
{:else if variant === "columns"}
	<div data-slot="release-notes" data-variant={variant} class={cn("mt-4 grid items-start gap-6 md:grid-cols-3", className)}>
		{#each release.groups as [kind, items] (kind)}
			<div class="flex flex-col gap-3 border-t pt-4">
				<KindTag {kind} count={items.length} />
				<ul class="flex flex-col gap-2">
					{#each items as item, i (i)}{@render change(kind, item)}{/each}
				</ul>
			</div>
		{/each}
	</div>
{:else}
	<div data-slot="release-notes" data-variant={variant} data-releases-tabs class={cn("mt-4 overflow-hidden rounded-xl border", className)}>
		<div role="tablist" aria-label={t.changelog.kinds} class="-ml-2 flex h-10 items-center gap-1 border-b pr-2 pl-4">
			{#each release.groups as [kind], i (kind)}
				<button
					type="button"
					role="tab"
					id={`${id}-tab-${i}`}
					aria-selected={i === tab}
					aria-controls={`${id}-panel-${i}`}
					onclick={() => (tab = i)}
					class="h-7 rounded-md px-3 text-xs text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-selected:bg-foreground/8 aria-selected:text-foreground"
				>
					{kind}
				</button>
			{/each}
		</div>
		{#each release.groups as [kind, items], i (i)}
			<div id={`${id}-panel-${i}`} role="tabpanel" aria-labelledby={`${id}-tab-${i}`} hidden={i !== tab}>
				<ul class="flex flex-col gap-2 px-5 py-4">
					{#each items as item, k (k)}{@render change(kind, item)}{/each}
				</ul>
			</div>
		{/each}
	</div>
{/if}
