<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import type { Snippet } from "svelte";
	import TabStrip from "./tab-strip.svelte";
	import type { LineTab } from "@hmziqrs/brand-core/data";
	import type { LineTabsProps } from "@hmziqrs/brand-core/props";

	let {
		tabs,
		value = $bindable(tabs[0]?.value ?? ""),
		label,
		class: className,
		...rest
	}: Omit<HTMLAttributes<HTMLElement>, "class" | "id"> & { id?: string } & Omit<LineTabsProps, "tabs"> & {
			tabs: (LineTab & { content: Snippet })[];
			class?: string;
		} = $props();

	const items = $derived(tabs.map((tab) => ({ value: tab.value, label: tab.label, count: tab.count })));
</script>

<TabStrip
	{...rest}
	data-slot="line-tabs"
	variant="line"
	driver="panel"
	{items}
	{label}
	{value}
	class={className}
	onvaluechange={(next) => (value = next)}
>
	{#snippet panel(item)}
		{#each tabs as tab (tab.value)}
			{#if tab.value === item.value}{@render tab.content()}{/if}
		{/each}
	{/snippet}
</TabStrip>
