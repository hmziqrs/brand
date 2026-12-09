<script lang="ts">
	import { cn } from "$brand/utils.js";
	import { type } from "@hmziqrs/brand-core/recipes";
	import type { SummaryBoxProps } from "@hmziqrs/brand-core/props";
	import Marker from "$brand/components/marker.svelte";
	import type { Snippet } from "svelte";

	let { label = "The short version", children, class: className }: SummaryBoxProps & { children: Snippet; class?: string } = $props();
</script>

<div data-slot="summary-box" class={cn("rounded-card border border-primary/45 px-6 py-6", className)}>
	<p class={cn("mb-2 flex items-center gap-2", type.label)}>
		<Marker />
		{label}
	</p>
	<div class="text-body">{@render children()}</div>
</div>
