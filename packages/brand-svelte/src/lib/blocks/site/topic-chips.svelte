<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import { cn } from "$brand/brand-utils.js";
	import Chip from "$brand/components/chip.svelte";
	import { chipGroup } from "@hmziqrs/brand-core/recipes";
	import type { TopicChipsProps } from "@hmziqrs/brand-core/props";
	import { brandkit_kit_topics_group } from "$paraglide/messages/brandkit_kit_topics_group.js";

	let {
		items,
		value = $bindable(),
		onChange,
		tone,
		itemText,
		labels,
		class: className,
		...rest
	}: TopicChipsProps & Omit<HTMLAttributes<HTMLDivElement>, keyof TopicChipsProps | "class"> & { onChange?: (value: string) => void; class?: string } = $props();

	const group = $derived(labels?.group ?? brandkit_kit_topics_group());
</script>

<div {...rest} data-slot="topic-chips" role="group" aria-label={group} class={cn(chipGroup, className)}>
	{#each items as t, ti (ti)}
		<Chip pressed={value === t} data-topic-chip="" data-value={t} tone={tone?.(t)} onclick={() => { value = t; onChange?.(t); }}>{itemText ? itemText(t) : t}</Chip>
	{/each}
</div>
