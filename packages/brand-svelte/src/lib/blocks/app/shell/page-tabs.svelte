<script lang="ts">
	import { brandkit_app_page_tabs_label } from "$paraglide/messages/brandkit_app_page_tabs_label.js";
	import TabStrip from "$brand/components/tab-strip.svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import type { PageTabsProps } from "@hmziqrs/brand-core/props";

	let {
		tabs,
		label,
		labels,
		sticky = false,
		class: className,
		...rest
	}: PageTabsProps & Omit<HTMLAttributes<HTMLElement>, keyof PageTabsProps | "class"> & {
		class?: string;
	} = $props();

	const text = $derived({
		tabs: labels?.tabs ?? brandkit_app_page_tabs_label(),
	});

	const routed = $derived(tabs.every((tab) => tab.href !== undefined));
	const items = $derived(
		tabs.map((tab, i) => ({ value: tab.href ?? String(i), label: tab.label, href: tab.href, count: tab.count })),
	);
	const activeIndex = $derived(tabs.findIndex((tab) => tab.active));
	const value = $derived(activeIndex >= 0 ? items[activeIndex]?.value : undefined);

	function select(next: string) {
		tabs[items.findIndex((item) => item.value === next)]?.onSelect?.();
	}
</script>

{#if tabs.length}
	{#if routed}
		<TabStrip {...rest} data-slot="page-tabs" variant="line" driver="route" {items} {value} label={label ?? text.tabs} {sticky} class={className} />
	{:else}
		<TabStrip {...rest} data-slot="page-tabs" variant="line" driver="pressed" {items} {value} label={label ?? text.tabs} {sticky} class={className} onvaluechange={select} />
	{/if}
{/if}
