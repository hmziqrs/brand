<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import type { Snippet } from "svelte";
	import ChevronDown from "@lucide/svelte/icons/chevron-down";
	import type { RailGroupProps } from "@hmziqrs/brand-core/props";
	import { railGroup, railGroupTitle, railGroupToggle, railList } from "@hmziqrs/brand-core/recipes";
	import { cn } from "$brand/brand-utils.js";
	import Tag from "$brand/components/tag.svelte";

	let {
		title,
		badge,
		collapsible = false,
		listId,
		open = true,
		onopenchange,
		"data-slot": slot = "rail-group",
		children,
		class: className,
		...rest
	}: Omit<HTMLAttributes<HTMLDivElement>, "class"> &
		RailGroupProps & {
			class?: string;
			children?: Snippet;
			"data-slot"?: string;
			open?: boolean;
			onopenchange?: (open: boolean) => void;
		} = $props();

	const foldable = $derived(collapsible && Boolean(title));
	const uid = $props.id();
	const titleId = $derived(title ? `${uid}-title` : undefined);
</script>

<div {...rest} data-slot={slot} data-rail-group class={cn(railGroup, className)}>
	{#if title}
		<h2 id={titleId} class={railGroupTitle}>
			{#if foldable}
				<button
					type="button"
					data-rail-group-toggle={title}
					aria-expanded={open}
					aria-controls={listId}
					onclick={() => onopenchange?.(!open)}
					class={railGroupToggle}
				>
					<span class="truncate">{title}</span>
					<span aria-hidden="true" class="size-2 shrink-0 rounded-full bg-primary opacity-0 transition-opacity group-aria-[expanded=false]/toggle:group-has-[[aria-current]]/rail:opacity-100 motion-reduce:transition-none"></span>
					{#if badge}<Tag>{badge}</Tag>{/if}
					<ChevronDown class="lucide ms-auto size-4 shrink-0 group-aria-expanded/toggle:rotate-180" aria-hidden="true" />
				</button>
			{:else}
				<span class="truncate">{title}</span>
				{#if badge}<Tag>{badge}</Tag>{/if}
			{/if}
		</h2>
	{/if}
	<ul id={listId} aria-labelledby={titleId} hidden={foldable && !open} class={railList}>
		{@render children?.()}
	</ul>
</div>
