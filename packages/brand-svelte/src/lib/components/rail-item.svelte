<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import type { Snippet } from "svelte";
	import ArrowUpRight from "@lucide/svelte/icons/arrow-up-right";
	import ChevronDown from "@lucide/svelte/icons/chevron-down";
	import { formatNumber } from "@hmziqrs/brand-core/i18n/format";
	import { railContains } from "@hmziqrs/brand-core/rail";
	import { railItem, railItemDeep, railNested, railToggle } from "@hmziqrs/brand-core/recipes";
	import type { RailItemData, RailItemProps } from "@hmziqrs/brand-core/props";
	import { brandkit_kit_contact_opens_new_tab } from "$paraglide/messages/brandkit_kit_contact_opens_new_tab.js";
	import { brandkit_kit_docs_collapse_group } from "$paraglide/messages/brandkit_kit_docs_collapse_group.js";
	import { brandkit_kit_docs_expand_group } from "$paraglide/messages/brandkit_kit_docs_expand_group.js";
	import { brandLocale } from "$brand/i18n.js";
	import { cn } from "$brand/brand-utils.js";
	import Tag from "$brand/components/tag.svelte";

	let {
		item,
		"data-slot": slot = "rail-item",
		driver = "static",
		current,
		index = 0,
		numbered = false,
		collapsible = false,
		open,
		listId,
		labels,
		onopenchange,
		row,
		after,
		class: className,
		...rest
	}: Omit<HTMLAttributes<HTMLLIElement>, "class"> &
		RailItemProps & {
			class?: string;
			"data-slot"?: string;
			onopenchange?: (open: boolean) => void;
			row?: Snippet<[RailItemData, number, boolean]>;
			after?: Snippet<[RailItemData, number]>;
		} = $props();

	const locale = brandLocale();
	let local = $state<boolean>();

	const externalText = $derived(labels?.external ?? brandkit_kit_contact_opens_new_tab());
	const expandText = $derived(labels?.expandGroup?.(item.label) ?? brandkit_kit_docs_expand_group({ name: item.label }));
	const collapseText = $derived(labels?.collapseGroup?.(item.label) ?? brandkit_kit_docs_collapse_group({ name: item.label }));
	const expanded = $derived(local ?? open ?? railContains(item, current));
	const kind = $derived(driver === "route" ? "page" : "location");
	const hrefOf = (entry: RailItemData) => entry.href ?? (driver === "route" ? undefined : `#${entry.id}`);
	const isCurrentOf = (entry: RailItemData) =>
		current !== undefined && (driver === "route" ? entry.id === current || entry.href === current : entry.id === current);
	const linkClassOf = (entry: RailItemData) =>
		cn(
			railItem,
			entry.depth === 3 && railItemDeep,
			driver === "route" && railContains(entry, current) && "text-foreground",
		);
	const controls = $derived(listId ?? `${slot}-${item.id}`);
	const hasList = $derived((item.children?.length ?? 0) > 0 && (collapsible || hrefOf(item) === undefined));
	const isCurrent = $derived(isCurrentOf(item));

	function toggle() {
		const next = !expanded;
		local = next;
		onopenchange?.(next);
	}
</script>

{#snippet entryLink(entry: RailItemData, index: number, nested: boolean, href: string)}
	<a
		{...entry.linkAttrs ?? {}}
		{href}
		target={entry.external === true ? "_blank" : undefined}
		rel={entry.external === true ? "noopener noreferrer" : undefined}
		aria-current={isCurrentOf(entry) ? kind : undefined}
		class={linkClassOf(entry)}
	>
		{#if !nested && numbered}<span class="min-w-6 text-xs font-medium tabular-nums text-brand-ink">{formatNumber(index + 1, locale, { minimumIntegerDigits: 2 })}</span>{/if}
		{#if !nested && row}{@render row(entry, index, isCurrentOf(entry))}{:else}<span data-rail-label class={driver === "route" ? "truncate" : undefined}>{entry.label}</span>{/if}
		{#if entry.badge}<Tag>{entry.badge}</Tag>{/if}
		{#if entry.external === true}
			<ArrowUpRight class="lucide size-4 shrink-0 opacity-70 rtl:-scale-x-100" aria-hidden="true" />
			<span class="sr-only">{externalText}</span>
		{/if}
	</a>
{/snippet}

{#snippet entryRow(entry: RailItemData, index: number, nested: boolean)}
	{const href = $derived(hrefOf(entry))}
	{const listed = $derived(!nested && hasList)}
	{#if href !== undefined}
		{#if listed}
			<div class="flex items-center gap-2">
				{@render entryLink(entry, index, nested, href)}
				<button
					type="button"
					data-rail-toggle
					aria-expanded={expanded}
					aria-controls={controls}
					aria-label={expanded ? collapseText : expandText}
					data-expand-label={expandText}
					data-collapse-label={collapseText}
					onclick={toggle}
					class={railToggle}
				>
					<ChevronDown class="lucide size-4 shrink-0 group-aria-expanded/toggle:rotate-180" aria-hidden="true" />
				</button>
			</div>
		{:else}
			{@render entryLink(entry, index, nested, href)}
		{/if}
	{:else if listed}
		<button
			type="button"
			data-rail-toggle
			aria-expanded={expanded}
			aria-controls={controls}
			data-expand-label={expandText}
			data-collapse-label={collapseText}
			onclick={toggle}
			class={cn("group/toggle", railItem, railContains(entry, current) && "text-foreground")}
		>
			<span class="truncate">{entry.label}</span>
			{#if entry.badge}<Tag>{entry.badge}</Tag>{/if}
			<ChevronDown class="lucide size-4 shrink-0 group-aria-expanded/toggle:rotate-180 ms-auto" aria-hidden="true" />
		</button>
	{:else}
		<span class={railItem}>
			<span data-rail-label class="truncate">{entry.label}</span>
			{#if entry.badge}<Tag>{entry.badge}</Tag>{/if}
		</span>
	{/if}
{/snippet}

<li {...rest} {...item.itemAttrs ?? {}} data-slot={slot} data-rail-item class={className}>
	{@render entryRow(item, index, false)}
	{#if isCurrent && after}{@render after(item, index)}{/if}
	{#if hasList}
		<ul id={controls} hidden={!expanded} class={railNested}>
			{#each item.children ?? [] as child, ci (child.id)}
				<li {...child.itemAttrs ?? {}} data-slot="rail-item" data-rail-item>
					{@render entryRow(child, ci, true)}
				</li>
			{/each}
		</ul>
	{/if}
</li>
