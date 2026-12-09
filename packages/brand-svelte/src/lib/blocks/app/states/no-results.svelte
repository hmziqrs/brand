<script lang="ts">
	import FilterX from "@lucide/svelte/icons/filter-x";
	import SearchX from "@lucide/svelte/icons/search-x";
	import { Button } from "$brand/ui/button/index.js";
	import EmptyState from "./empty-state.svelte";
	import type { NoResultsProps } from "@hmziqrs/brand-core/props";

	let {
		query = "",
		filtered = false,
		clearHref,
		noun = "results",
		class: className,
	}: NoResultsProps & { class?: string } = $props();

	const title = $derived(
		filtered
			? `No ${noun} match these filters`
			: query
				? `Nothing matches “${query}”`
				: "Nothing matches your search",
	);
	const description = $derived(filtered ? "Try removing a filter." : "Check the spelling or search for something else.");
	const label = $derived(filtered ? "Clear filters" : "Clear search");
	const Icon = $derived(filtered ? FilterX : SearchX);
</script>

<EmptyState data-slot="no-results" icon={Icon} {title} {description} class={className}>
	{#snippet actions()}
		<Button variant="outline" href={clearHref}>{label}</Button>
	{/snippet}
</EmptyState>
