<script lang="ts">
	import Inbox from "@lucide/svelte/icons/inbox";
	import * as Empty from "$brand/ui/empty/index.js";
	import IconTile from "$brand/components/icon-tile.svelte";
	import Marker from "$brand/components/marker.svelte";
	import Rings from "$brand/components/rings.svelte";
	import { cn } from "$brand/brand-utils.js";
	import type { Component, Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import type { EmptyStateProps } from "@hmziqrs/brand-core/props";

	let {
		icon,
		art = "icon",
		seed = "sightline",
		title,
		as: Title = "p",
		lede,
		description,
		actions,
		size = "block",
		class: className,
		...rest
	}: Omit<EmptyStateProps, "title" | "description"> &
		Omit<HTMLAttributes<HTMLDivElement>, keyof EmptyStateProps> & {
			icon?: Component<{ class?: string }>;
			title: string | Snippet;
			description?: string | Snippet;
			actions?: Snippet;
			class?: string;
		} = $props();

	const isRings = $derived(art === "rings");
	const showIcon = $derived(art === "icon");
	const Art = $derived(icon ?? Inbox);
</script>

{#if size === "inline"}
	<p data-slot="empty-state" class={cn("flex items-center gap-3 py-8 text-muted-foreground", className)} {...rest}>
		<Marker class="text-brand-ink" />
		{#if typeof title === "string"}{title}{:else}{@render title()}{/if}
	</p>
{:else}
	<Empty.Root
		data-slot="empty-state"
		class={cn("rounded-none p-0", isRings && "flex-row text-start", "gap-4 py-16", className)}
		{...rest}
	>
		{#if isRings}
			<div class="w-20 shrink-0 opacity-50" aria-hidden="true">
				<Rings {seed} />
			</div>
		{:else if showIcon}
			<IconTile>
				<Art class="lucide" />
			</IconTile>
		{/if}
		<Empty.Header class={cn("min-w-0 max-w-sm", isRings && "items-start text-start")}>
			<svelte:element this={Title} class="text-lg font-medium">
				{#if typeof title === "string"}{title}{:else}{@render title()}{/if}
			</svelte:element>
			{#if lede}
				<p class="text-sm text-muted-foreground">{lede}</p>
			{:else if description}
				<p class="text-sm text-muted-foreground">
					{#if typeof description === "string"}{description}{:else}{@render description()}{/if}
				</p>
			{/if}
			{#if actions}
				<Empty.Content class={cn("w-auto max-w-full flex-row flex-wrap gap-2", isRings ? "justify-start" : "justify-center")}>
					{@render actions()}
				</Empty.Content>
			{/if}
		</Empty.Header>
	</Empty.Root>
{/if}
