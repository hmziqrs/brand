<script lang="ts">
	import Inbox from "@lucide/svelte/icons/inbox";
	import IconTile from "$brand/components/icon-tile.svelte";
	import Rings from "$brand/components/rings.svelte";
	import { cn } from "$brand/utils.js";
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import type { EmptyStateProps } from "@hmziq/brand-core/props";
	import type { Icon } from "$brand/blocks/app/shell/types.js";

	let {
		/** Defaults to Inbox. */
		icon,
		art = "icon",
		seed = "sightline",
		title,
		as: Title = "p",
		lede,
		description,
		actions,
		size = "page",
		class: className,
		...rest
	}: Omit<EmptyStateProps, "title" | "description"> &
		Omit<HTMLAttributes<HTMLDivElement>, keyof EmptyStateProps> & {
			icon?: Icon;
			title: string | Snippet;
			description?: string | Snippet;
			actions?: Snippet;
			class?: string;
		} = $props();

	const Art = $derived(icon ?? Inbox);

	const sizes = {
		page: "gap-4 py-16",
		section: "gap-3 py-10",
		compact: "gap-3 py-6",
	} as const;
	const titleSizes = {
		page: "text-lg font-medium tracking-tight",
		section: "text-base font-medium",
		compact: "text-sm font-medium",
	} as const;
</script>

<div
	data-slot="empty-state"
	class={cn(
		"flex w-full min-w-0 flex-1 flex-col items-center justify-center text-center",
		art === "rings" && "flex-row text-left",
		sizes[size],
		className,
	)}
	{...rest}
>
	{#if art === "rings"}
		<div class="w-20 shrink-0 opacity-50" aria-hidden="true">
			<Rings {seed} />
		</div>
	{:else}
		<IconTile>
			<Art class="lucide" />
		</IconTile>
	{/if}
	<div class={cn("flex min-w-0 max-w-sm flex-col gap-2", art === "rings" && "items-start")}>
		<svelte:element this={Title} class={titleSizes[size]}>
			{#if typeof title === "string"}{title}{:else}{@render title()}{/if}
		</svelte:element>
		{#if lede}
			<p class="text-sm/relaxed text-muted-foreground">{lede}</p>
		{:else if description}
			<p class="text-sm/relaxed text-muted-foreground">
				{#if typeof description === "string"}{description}{:else}{@render description()}{/if}
			</p>
		{/if}
		{#if actions}
			<div class={cn("mt-2 flex flex-wrap gap-2", art === "rings" ? "justify-start" : "justify-center")}>
				{@render actions()}
			</div>
		{/if}
	</div>
</div>
