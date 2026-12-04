<script lang="ts">
	import { cn } from "$brand/utils.js";
	import { type } from "@hmziq/brand-core/recipes";
	import type { SummaryBoxProps } from "@hmziq/brand-core/props";
	import Marker from "$brand/components/marker.svelte";
	import type { Snippet } from "svelte";

	let { label = "The short version", children, class: className }: SummaryBoxProps & { children: Snippet; class?: string } = $props();
</script>

<div data-slot="summary-box" class={cn("rounded-xl border border-primary/45 px-5 py-5", className)}>
	<p class={cn("mb-2 flex items-center gap-2", type.kicker)}>
		<Marker />
		{label}
	</p>
	<div class="leading-[1.7]">{@render children()}</div>
</div>
