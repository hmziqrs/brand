<script lang="ts">
	import ArrowDownRight from "@lucide/svelte/icons/arrow-down-right";
	import ArrowUpRight from "@lucide/svelte/icons/arrow-up-right";
	import Minus from "@lucide/svelte/icons/minus";
	import { cn } from "$brand/utils.js";
	import type { MetricTrendProps } from "@hmziqrs/brand-core/props";

	let {
		change,
		good = "up",
		format = "percent",
		comparison,
		class: className,
		...rest
	}: MetricTrendProps & { class?: string } & Record<string, unknown> = $props();

	const direction = $derived(change > 0 ? "up" : change < 0 ? "down" : "flat");
	const Icon = $derived(direction === "up" ? ArrowUpRight : direction === "down" ? ArrowDownRight : Minus);

	const tone = $derived(
		direction === "flat" || good === "neither"
			? "text-muted-foreground"
			: direction === good
				? "text-success"
				: "text-destructive",
	);

	const suffix = $derived(format === "percent" ? "%" : format === "points" ? " points" : "");
	const magnitude = $derived.by(() => {
		const n = format === "percent" ? Math.abs(change) * 100 : Math.abs(change);
		return n.toLocaleString("en-US", { maximumFractionDigits: 1 });
	});
	const text = $derived(direction === "flat" ? "No change" : `${change > 0 ? "+" : "−"}${magnitude}${suffix}`);

	const spoken = $derived(
		direction === "flat"
			? `No change${comparison ? ` ${comparison}` : ""}`
			: `${direction === "up" ? "Up" : "Down"} ${magnitude}${suffix}${comparison ? ` ${comparison}` : ""}`,
	);
</script>

<span data-slot="metric-trend" class={cn("inline-flex flex-wrap items-center gap-x-2 gap-y-1", className)} {...rest}>
	<span class={cn("inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap", tone)} aria-hidden="true">
		<Icon class="lucide size-4 shrink-0" />
		{text}
	</span>
	{#if comparison}
		<span class="text-xs whitespace-nowrap text-muted-foreground" aria-hidden="true">{comparison}</span>
	{/if}
	<span class="sr-only">{spoken}</span>
</span>
