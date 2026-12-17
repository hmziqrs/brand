<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import type { Snippet } from "svelte";
	import type { RailGroupProps } from "@hmziqrs/brand-core/props";
	import { railGroup, railGroupTitle, railList } from "@hmziqrs/brand-core/recipes";
	import { cn } from "$brand/brand-utils.js";
	import Tag from "$brand/components/tag.svelte";

	let {
		title,
		badge,
		"data-slot": slot = "rail-group",
		children,
		class: className,
		...rest
	}: Omit<HTMLAttributes<HTMLDivElement>, "class"> &
		RailGroupProps & { class?: string; children?: Snippet; "data-slot"?: string } = $props();
</script>

<div {...rest} data-slot={slot} data-rail-group class={cn(railGroup, className)}>
	{#if title}
		<h2 class={railGroupTitle}>
			<span class="truncate">{title}</span>
			{#if badge}<Tag>{badge}</Tag>{/if}
		</h2>
	{/if}
	<ul class={railList}>
		{@render children?.()}
	</ul>
</div>
