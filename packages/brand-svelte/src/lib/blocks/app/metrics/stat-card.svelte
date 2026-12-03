<script lang="ts">
	import ErrorState from "$brand/blocks/app/states/error-state.svelte";
	import { Skeleton } from "$brand/ui/skeleton/index.js";
	import { cn } from "$brand/utils.js";
	import type { Snippet } from "svelte";
	import MetricTrend from "./metric-trend.svelte";
	import type { MetricTrendProps } from "./types.js";

	let {
		label,
		/** Already formatted: "48,210", "42.1%", "1.8 s". */
		value,
		trend,
		/** One line under the number. */
		hint,
		/** Makes the whole card a link. */
		href,
		/** A small chart under the number. */
		chart,
		status = "success",
		/** What the compact error's "Try again" runs. */
		onRetry,
		/** With no JavaScript, "Try again" is a link: the same URL, asked for again. */
		retryHref,
		class: className,
		...rest
	}: {
		label: Snippet | string;
		/** Already formatted: "48,210", "42.1%", "1.8 s". A string is enough; a snippet for anything richer. */
		value: Snippet | string;
		trend?: MetricTrendProps;
		hint?: Snippet | string;
		href?: string;
		chart?: Snippet;
		status?: "pending" | "error" | "success";
		onRetry?: () => void | Promise<void>;
		retryHref?: string;
		class?: string;
	} & Record<string, unknown> = $props();

	const root = $derived(
		cn(
			"flex min-w-0 flex-col gap-2.5 rounded-xl border border-border px-4 py-4",
			href && "outline-none transition-colors hover:border-primary/50 focus-visible:ring-3 focus-visible:ring-ring/50",
			className,
		),
	);
</script>

{#snippet body()}
	<span class="truncate text-sm text-muted-foreground">
		{#if typeof label === "string"}{label}{:else}{@render label()}{/if}
	</span>
	{#if status === "pending"}
		<Skeleton class="h-8 w-20" />
		<div class="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
			<Skeleton class="h-4 w-14" />
			<Skeleton class="h-4 w-20" />
		</div>
	{:else if status === "error"}
		<ErrorState size="compact" {onRetry} {retryHref} />
	{:else}
		<span class="text-2xl font-medium tracking-[-0.02em]">{#if typeof value === "string"}{value}{:else}{@render value()}{/if}</span>
		{#if trend}<MetricTrend {...trend} />{/if}
		{#if hint}
			<p class="text-sm text-muted-foreground">
				{#if typeof hint === "string"}{hint}{:else}{@render hint()}{/if}
			</p>
		{/if}
		{@render chart?.()}
	{/if}
{/snippet}

{#if href}
	<a {href} data-slot="stat-card" class={root} {...rest}>
		{@render body()}
	</a>
{:else}
	<div data-slot="stat-card" class={root} {...rest}>
		{@render body()}
	</div>
{/if}
