<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import type { Snippet } from "svelte";
	import { untrack } from "svelte";
	import { brandkit_kit_docs_no_match } from "$paraglide/messages/brandkit_kit_docs_no_match.js";
	import { matchesSearch } from "@hmziqrs/brand-core/i18n/format";
	import {
		railContains,
		railFind,
		railGroupListId,
		railMarkerBox,
		railSetFolded,
		railSpy,
		railStorageKey,
		railStore,
		railUnfoldCurrent,
		readRailFolded,
		syncRailItems,
		watchRailLayout,
		writeRailFolded,
		type RailBox,
	} from "@hmziqrs/brand-core/rail";
	import { railList, railMarker } from "@hmziqrs/brand-core/recipes";
	import type { RailItemData, RailProps } from "@hmziqrs/brand-core/props";
	import { brandLocale } from "$brand/i18n.js";
	import { cn } from "$brand/brand-utils.js";
	import RailGroup from "$brand/components/rail-group.svelte";
	import RailItem from "$brand/components/rail-item.svelte";

	type Row = { entry: RailItemData; key: number; index: number };
	type RowList = {
		gi: number;
		title?: string;
		badge?: string;
		collapsible: boolean;
		foldable?: boolean;
		listId?: string;
		rows: Row[];
	};

	let {
		items,
		groups,
		driver = "static",
		current,
		numbered = false,
		marker = false,
		filter = "",
		label,
		"data-slot": slotProp,
		labels,
		persistKey,
		item: rowSnippet,
		after,
		oncurrentchange,
		class: className,
		...rest
	}: Omit<HTMLAttributes<HTMLElement>, "class"> &
		RailProps & {
			class?: string;
			item?: Snippet<[RailItemData, number, boolean]>;
			after?: Snippet<[RailItemData, number]>;
			oncurrentchange?: (detail: { id: string; label: string }) => void;
		} = $props();
	const uid = $props.id();

	const locale = brandLocale();
	const slot = $derived(slotProp ?? (driver === "scrollspy" ? "toc" : "rail"));
	const grouped = $derived(groups !== undefined);
	const noMatchText = $derived(labels?.noMatch?.(filter) ?? brandkit_kit_docs_no_match({ query: filter }));

	let root = $state<HTMLElement>();
	let toggled = $state<Record<string, boolean>>({});
	let active = $state<string>();
	let box = $state<RailBox>();
	let glide = $state(false);
	let layout = $state(0);
	let folded = $state<readonly string[]>([]);

	const matchesRow = (entry: RailItemData): boolean =>
		matchesSearch(entry.label, filter, locale) || (entry.children ?? []).some(matchesRow);
	const rowsOf = (list: readonly RailItemData[]): Row[] =>
		list
			.map((entry, key) => ({ entry, key }))
			.filter(({ entry }) => matchesRow(entry))
			.map((row, index) => ({ ...row, index }));
	const listIdOf = (gi: number, key: number) => `${slot}-${uid}-${gi}-${key}`;
	const isOpen = (id: string, entry: RailItemData) => toggled[id] ?? railContains(entry, current);
	const groupOpen = (section: RowList) => !section.foldable || !folded.includes(section.title ?? "");
	const setGroupOpen = (title: string, open: boolean) => {
		folded = railSetFolded(folded, title, !open);
		if (persistKey === undefined) return;
		const store = railStore();
		const key = railStorageKey(persistKey);
		writeRailFolded(store, key, railSetFolded(readRailFolded(store, key), title, !open));
	};

	const sections = $derived(
		(groups ?? [])
			.map((group, gi) => ({
				gi,
				title: group.title,
				badge: group.badge,
				collapsible: group.collapsible ?? true,
				foldable: group.collapsible === true && Boolean(group.title),
				listId: railGroupListId(`${slot}-${uid}`, gi),
				rows: rowsOf(group.items),
			}))
			.filter((section) => section.rows.length > 0),
	);
	const itemList = $derived<RowList>({ gi: 0, collapsible: true, rows: rowsOf(items ?? []) });
	const lists = $derived<RowList[]>(grouped ? sections : [itemList]);
	const flatEmpty = $derived(!grouped && filter !== "" && itemList.rows.length === 0);

	const currentId = $derived(driver === "scrollspy" ? (active ?? current) : current);
	const spyIds = $derived(
		lists.flatMap((list) =>
			list.rows.flatMap(({ entry, key }) => {
				const id = listIdOf(list.gi, key);
				const children = list.collapsible && isOpen(id, entry) ? (entry.children ?? []) : [];
				return [entry.id, ...children.map((child) => child.id)];
			}),
		),
	);
	const tag = $derived(grouped ? "nav" : marker ? "div" : "ul");
	const rootClass = $derived(
		grouped
			? cn("relative flex flex-col gap-6 text-sm", className)
			: marker
				? cn("relative", className)
				: cn(railList, className),
	);

	const allEntries = $derived([...(items ?? []), ...(groups ?? []).flatMap((group) => group.items)]);

	const report = (id: string) => {
		if (id === active) return;
		active = id;
		oncurrentchange?.({ id, label: railFind(allEntries, id)?.label ?? "" });
	};

	$effect(() => {
		if (persistKey === undefined) return;
		folded = readRailFolded(railStore(), railStorageKey(persistKey));
	});

	$effect(() => {
		void currentId;
		void groups;
		const before = untrack(() => folded);
		const next = railUnfoldCurrent(before, groups ?? [], currentId);
		if (next !== before) folded = next;
	});

	$effect(() => {
		if (driver !== "scrollspy" || !root) return;
		return watchRailLayout(() => (layout += 1));
	});

	$effect(() => {
		if (driver !== "scrollspy" || !root) return;
		void layout;
		void spyIds;
		syncRailItems(root);
	});

	$effect(() => {
		if (driver !== "scrollspy") return;
		void layout;
		return railSpy(spyIds, (id) => untrack(() => report(id)), { initial: true });
	});

	$effect(() => {
		if (!marker || !root) return;
		void currentId;
		void Object.values(toggled);
		box = railMarkerBox(root);
	});

	$effect(() => {
		const nav = root;
		if (!marker || !nav) return;
		const watch = new ResizeObserver(() => (box = railMarkerBox(nav)));
		watch.observe(nav);
		const direction = new MutationObserver(() => (box = railMarkerBox(nav)));
		direction.observe(document.documentElement, { attributes: true, attributeFilter: ["dir"] });
		const layoutWatch = watchRailLayout(() => (box = railMarkerBox(nav)));
		const frame = requestAnimationFrame(() => (glide = true));
		return () => {
			watch.disconnect();
			direction.disconnect();
			layoutWatch();
			cancelAnimationFrame(frame);
		};
	});

	$effect(() => {
		if (driver !== "route" || !root) return;
		root.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ block: "nearest" });
	});
</script>

{#snippet markerSpan()}
	<span
		aria-hidden="true"
		data-rail-marker
		data-placed={box ? "" : undefined}
		data-glide={glide ? "" : undefined}
		class={railMarker}
		style:transform={box ? `translate(${box.x}px, ${box.y}px)` : undefined}
		style:height={box ? `${box.height}px` : undefined}
	></span>
{/snippet}

{#snippet rowItems(list: RowList)}
	{#each list.rows as row (row.key)}
		{const id = $derived(listIdOf(list.gi, row.key))}
		<RailItem
			item={row.entry}
			{driver}
			current={currentId}
			index={row.index}
			{numbered}
			collapsible={list.collapsible}
			open={isOpen(id, row.entry)}
			listId={id}
			{labels}
			onopenchange={(next) => (toggled[id] = next)}
			row={rowSnippet}
			{after}
		/>
	{/each}
{/snippet}

<svelte:element
	this={tag}
	{...rest}
	bind:this={root}
	data-slot={slot}
	data-rail-driver={driver}
	aria-label={grouped ? label : undefined}
	class={rootClass}
>
	{#if grouped}
		{#each sections as section (section.gi)}
			<RailGroup
				title={section.title}
				badge={section.badge}
				collapsible={section.foldable}
				open={groupOpen(section)}
				listId={section.listId}
				onopenchange={(next) => setGroupOpen(section.title ?? "", next)}
			>
				{@render rowItems(section)}
			</RailGroup>
		{:else}
			{#if filter !== ""}<p class="text-sm text-muted-foreground">{noMatchText}</p>{/if}
		{/each}
		{#if marker}{@render markerSpan()}{/if}
	{:else if marker}
		{@render markerSpan()}
		<ul class={railList}>
			{@render rowItems(itemList)}
			{#if flatEmpty}<li class="text-sm text-muted-foreground">{noMatchText}</li>{/if}
		</ul>
	{:else}
		{@render rowItems(itemList)}
		{#if flatEmpty}<li class="text-sm text-muted-foreground">{noMatchText}</li>{/if}
	{/if}
</svelte:element>
