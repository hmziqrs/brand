<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import { untrack, type Component, type Snippet } from "svelte";
	import { tabStripKey } from "@hmziqrs/brand-core/tab-strip";
	import { tabStrip, tabStripItem } from "@hmziqrs/brand-core/recipes";
	import type { TabStripItem, TabStripProps } from "@hmziqrs/brand-core/props";
	import Tag from "$brand/components/tag.svelte";
	import { cn } from "$brand/brand-utils.js";

	type TabStripEntry = Omit<TabStripItem, "icon"> & { icon?: Component<{ class?: string; "aria-hidden"?: "true" }> };

	let {
		variant = "line",
		driver = "panel",
		items,
		value,
		label,
		sticky = false,
		labels: _labels,
		"data-slot": slot = "tab-strip",
		onvaluechange,
		onValueChange,
		onkeydown: onkeydownProp,
		panel,
		class: className,
		...rest
	}: Omit<HTMLAttributes<HTMLElement>, "class"> &
		Omit<TabStripProps, "items"> & {
			items: readonly TabStripEntry[];
			class?: string;
			onvaluechange?: (value: string) => void;
			onValueChange?: (value: string) => void;
			panel?: Snippet<[TabStripEntry]>;
		} = $props();

	const id = $props.id();

	let root = $state<HTMLElement>();
	let picked = $state<string | undefined>(untrack(() => value));
	let roved = $state<number | undefined>(undefined);

	$effect.pre(() => {
		picked = value;
		roved = undefined;
	});

	const activeIndex = $derived(Math.max(0, items.findIndex((item) => item.value === picked)));
	const selectedValue = $derived(items[activeIndex]?.value);
	const stop = $derived(roved ?? activeIndex);
	const stickyClass = $derived(sticky ? "sticky top-0 z-10 bg-background" : undefined);
	const listClass = $derived(tabStrip[variant]);
	const itemClass = $derived(tabStripItem[variant]);
	const rootClass = $derived(
		driver === "panel"
			? cn("flex flex-col gap-6", className)
			: driver === "route"
				? cn(stickyClass, className)
				: cn(listClass, stickyClass, className),
	);

	function select(index: number) {
		const chosen = items[index];
		if (!chosen) return;
		picked = chosen.value;
		roved = undefined;
		(onvaluechange ?? onValueChange)?.(chosen.value);
	}

	function onkeydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLElement }) {
		onkeydownProp?.(event);
		if (!root || driver === "pressed") return;
		const target =
			event.target instanceof Element ? event.target.closest<HTMLElement>("[data-slot='tab-strip-item']") : null;
		if (!target || target.closest("[data-tab-strip-driver]") !== root) return;
		const all = [...root.querySelectorAll<HTMLElement>("[data-slot='tab-strip-item']")].filter(
			(item) => item.closest("[data-tab-strip-driver]") === root,
		);
		const next = tabStripKey(event, all, all.indexOf(target), getComputedStyle(root).direction === "rtl");
		if (next === undefined) return;
		event.preventDefault();
		all[next]?.focus();
		if (driver === "panel") select(next);
	}
</script>

<svelte:element
	this={driver === "route" ? "nav" : "div"}
	{...rest}
	bind:this={root}
	data-slot={slot}
	data-variant={variant}
	data-tab-strip-driver={driver}
	data-value={driver === "route" ? undefined : selectedValue}
	role={driver === "pressed" ? "group" : undefined}
	aria-label={driver === "panel" ? undefined : label}
	class={rootClass}
	{onkeydown}
>
	{#if driver === "panel"}
		<div role="tablist" aria-label={label} class={cn(listClass, stickyClass)}>
			{#each items as item, i (item.value)}
				<button
					type="button"
					role="tab"
					id="{id}-tab-{i}"
					aria-selected={i === activeIndex}
					aria-controls="{id}-panel-{i}"
					tabindex={i === stop ? 0 : -1}
					data-slot="tab-strip-item"
					data-value={item.value}
					class={itemClass}
					onclick={() => select(i)}
				>
					{#if item.icon}<item.icon class="lucide size-4 shrink-0" aria-hidden="true" />{/if}
					{item.label}
					{#if item.count !== undefined}<Tag>{item.count}</Tag>{/if}
				</button>
			{/each}
		</div>
		{#each items as item, i (item.value)}
			<div
				role="tabpanel"
				id="{id}-panel-{i}"
				aria-labelledby="{id}-tab-{i}"
				hidden={i !== activeIndex}
				tabindex="0"
				data-value={item.value}
				class="outline-none"
			>
				{@render panel?.(item)}
			</div>
		{/each}
	{:else if driver === "pressed"}
		{#each items as item, i (item.value)}
			<button
				type="button"
				aria-pressed={item.value === picked}
				data-slot="tab-strip-item"
				data-value={item.value}
				class={itemClass}
				onclick={() => select(i)}
			>
				{#if item.icon}<item.icon class="lucide size-4 shrink-0" aria-hidden="true" />{/if}
				{item.label}
				{#if item.count !== undefined}<Tag>{item.count}</Tag>{/if}
			</button>
		{/each}
	{:else}
		<ul class={listClass}>
			{#each items as item (item.value)}
				<li class="shrink-0">
					<a
						href={item.href}
						aria-current={item.value === value ? "page" : undefined}
						data-slot="tab-strip-item"
						data-value={item.value}
						class={itemClass}
					>
						{#if item.icon}<item.icon class="lucide size-4 shrink-0" aria-hidden="true" />{/if}
						{item.label}
						{#if item.count !== undefined}<Tag>{item.count}</Tag>{/if}
					</a>
				</li>
			{/each}
		</ul>
	{/if}
</svelte:element>
