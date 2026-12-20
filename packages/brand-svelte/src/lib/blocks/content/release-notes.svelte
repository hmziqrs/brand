<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import { brandkit_kit_changelog_kinds } from "$paraglide/messages/brandkit_kit_changelog_kinds.js";
	import { brandkit_kit_changelog_hide } from "$paraglide/messages/brandkit_kit_changelog_hide.js";
	import { brandkit_kit_changelog_show_all } from "$paraglide/messages/brandkit_kit_changelog_show_all.js";
	import ChevronDown from "@lucide/svelte/icons/chevron-down";
	import ChevronUp from "@lucide/svelte/icons/chevron-up";
	import { changeCount, changeSegments, isBreaking, itemText, KIND_TONE, releaseSummary, spotFor, type ChangeSegment } from "@hmziqrs/brand-core/changelog";
	import { cn } from "$brand/brand-utils.js";
	import InlineCode from "$brand/components/inline-code.svelte";
	import Tag from "$brand/components/tag.svelte";
	import TabStrip from "$brand/components/tab-strip.svelte";
	import type { ChangeItem } from "./types.js";
	import type { ReleaseNotesProps } from "@hmziqrs/brand-core/props";

	let {
		release,
		variant = "grouped",
		collapsible = false,
		spots,
		full,
		labels,
		spot = $bindable(null),
		open = $bindable(false),
		class: className, ...rest
	}: Omit<HTMLAttributes<HTMLElement>, "class"> & ReleaseNotesProps & {
		spot?: string | null;
		open?: boolean;
		class?: string;
	} = $props();

	let groupClosed = $state<Record<string, boolean>>({});
	const dots = "absolute top-[0.6em] start-0 size-2 rounded-full border transition-colors motion-reduce:transition-none";
	const count = $derived(changeCount(release));
	const kindsLabel = $derived(labels?.kinds ?? brandkit_kit_changelog_kinds());
	const hideLabel = $derived(labels?.hide ?? brandkit_kit_changelog_hide());
	const showAll = (n: number) => (labels?.showAll ? labels.showAll(n) : brandkit_kit_changelog_show_all({ count: n }));

	const short = $derived(releaseSummary(release));
	const partOf = (kind: string, item: ChangeItem) => spotFor(spots, full ?? release, kind, item);
	const summary = $derived(variant === "summary");
	const folded = $derived((summary || collapsible) && !open);
	const kindItems = $derived(release.groups.map(([kind], i) => ({ value: String(i), label: kind })));
	const toggleGroup = (kind: string) => {
		groupClosed[kind] = !groupClosed[kind];
	};
</script>

{#snippet words(segments: ChangeSegment[])}{#each segments as s, i (i)}{#if s.kind === "code"}<InlineCode>{s.value}</InlineCode>{:else if s.kind === "bold"}<strong class="font-semibold text-foreground">{@render words(s.inner ?? [])}</strong>{:else if s.kind === "link"}<a href={s.href} target="_blank" rel="noopener" class="font-medium text-foreground underline decoration-brand-ink/60 decoration-1 underline-offset-4 hover:decoration-brand-ink">{s.value}</a>{:else}{s.value}{/if}{/each}{/snippet}

{#snippet body(item: ChangeItem)}
	{const breaking = $derived(isBreaking(item))}
	{@render words(changeSegments(itemText(item)))}
	{#if typeof item !== "string"}
		<ul class={cn("mt-2 flex flex-col gap-1 border-s ps-3 text-sm text-foreground/85", breaking ? "border-destructive/45" : "border-border")}>
			{#each item.sub as line, k (k)}<li>{@render words(changeSegments(line))}</li>{/each}
		</ul>
	{/if}
{/snippet}

{#snippet change(kind: string, item: ChangeItem)}
	{const part = $derived(partOf(kind, item))}
	{const breaking = $derived(isBreaking(item))}
	<li
		data-change
		data-breaking={breaking || undefined}
		data-spot={part ?? undefined}
		class={cn("relative ps-4 text-sm [overflow-wrap:anywhere]", part && "cursor-default")}
		onpointerenter={part ? () => (spot = part) : undefined}
		onpointerleave={part ? () => (spot = null) : undefined}
	>
		<i aria-hidden="true" class={cn(dots, part && spot === part ? "border-primary bg-primary" : breaking ? "border-destructive bg-destructive" : "border-muted-foreground")}></i>
		{@render body(item)}
	</li>
{/snippet}

{#snippet toggleBtn(top: boolean)}
	<button
		type="button"
		data-release-toggle
		data-hide={hideLabel}
		data-show={showAll(count)}
		hidden={!summary && !collapsible}
		aria-expanded={open ? "true" : "false"}
		onclick={() => (open = !open)}
		class={cn(
			"inline-flex items-center gap-2 self-start rounded-full border py-2 pe-3 ps-2 text-sm font-medium transition-colors outline-none hover:border-primary/55 focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none",
			top ? "mb-1" : "mt-4",
		)}
	>
		<span data-icon="down" hidden={open} class="contents"><ChevronDown class="lucide size-4" /></span>
		<span data-icon="up" hidden={!open} class="contents"><ChevronUp class="lucide size-4" /></span>
		<span data-label>{open ? hideLabel : showAll(count)}</span>
	</button>
{/snippet}

{#snippet rows()}
	{#each release.groups as [kind, items] (kind)}
		{const isOpen = $derived(!groupClosed[kind])}
		<div data-group={kind} data-closed={!isOpen || undefined} class="grid items-start gap-x-4 gap-y-2 group-data-[variant=summary]/notes:mt-4 md:grid-cols-[7.5rem_minmax(0,1fr)]">
			<button
				type="button"
				data-group-toggle
				aria-expanded={isOpen ? "true" : "false"}
				onclick={() => toggleGroup(kind)}
				class="inline-flex cursor-pointer items-center gap-1 self-start rounded-control pt-1 text-start outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
			>
				<ChevronDown class={cn("lucide size-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none", !isOpen && "-rotate-90 rtl:rotate-90")} />
				<Tag tone={KIND_TONE[kind]} data-kind={kind}>{kind}</Tag>
				<span data-group-count class="text-xs text-muted-foreground tabular-nums">{items.length}</span>
			</button>
			<ul hidden={!isOpen} class="flex max-w-[46rem] min-w-0 flex-col gap-2">
				{#each items as item, i (i)}{@render change(kind, item)}{/each}
			</ul>
		</div>
	{/each}
{/snippet}

{#if variant === "grouped" || variant === "summary"}
	<div {...rest} data-slot="release-notes" data-variant={variant} data-collapsible={collapsible || undefined} data-open={open || undefined} class={cn(summary ? "group/notes mt-3" : "group/notes mt-4 flex flex-col gap-4", className)}>
		{#if collapsible && !summary}
			{@render toggleBtn(true)}
		{/if}
		<p data-release-summary hidden={!folded} class="max-w-[46rem] text-sm text-foreground/80 [overflow-wrap:anywhere]">{short}</p>
		<div data-release-rest hidden={folded} class="contents">
			{@render rows()}
		</div>
		{#if !collapsible || summary}
			{@render toggleBtn(false)}
		{/if}
	</div>
{:else if variant === "tagged"}
	<ul {...rest} data-slot="release-notes" data-variant={variant} class={cn("mt-4 flex max-w-[46rem] flex-col gap-2", className)}>
		{#each release.groups as [kind, items] (kind)}
			{#each items as item, i (i)}
				<li class="relative grid items-start gap-x-3 gap-y-1 ps-4 text-sm [overflow-wrap:anywhere] md:grid-cols-[auto_minmax(0,1fr)]">
					<i aria-hidden="true" class={cn(dots, "border-muted-foreground")}></i>
					<span class="justify-self-start">
						<Tag tone={KIND_TONE[kind]} data-kind={kind}>{kind}</Tag>
					</span>
					<span class="min-w-0">{@render body(item)}</span>
				</li>
			{/each}
		{/each}
	</ul>
{:else if variant === "columns"}
	<div {...rest} data-slot="release-notes" data-variant={variant} class={cn("mt-4 grid items-start gap-6 md:grid-cols-3", className)}>
		{#each release.groups as [kind, items] (kind)}
			<div class="flex flex-col gap-3 border-t pt-4">
				<Tag tone={KIND_TONE[kind]} data-kind={kind}>{kind}{` ${items.length}`}</Tag>
				<ul class="flex flex-col gap-2">
					{#each items as item, i (i)}{@render change(kind, item)}{/each}
				</ul>
			</div>
		{/each}
	</div>
{:else}
	<div {...rest} data-slot="release-notes" data-variant={variant} data-releases-tabs class={cn("mt-4 overflow-hidden rounded-card border", className)}>
		<TabStrip variant="segmented" driver="panel" label={kindsLabel} items={kindItems} value="0" class="items-start gap-0 p-2">
			{#snippet panel(item)}
				{#each release.groups as [kind, items], i (kind)}
					{#if String(i) === item.value}
						<ul class="flex flex-col gap-2 px-6 py-4">
							{#each items as entry, k (k)}{@render change(kind, entry)}{/each}
						</ul>
					{/if}
				{/each}
			{/snippet}
		</TabStrip>
	</div>
{/if}
