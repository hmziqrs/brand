<script lang="ts">
	import FilterX from "@lucide/svelte/icons/filter-x";
	import SearchX from "@lucide/svelte/icons/search-x";
	import { Button } from "$brand/ui/button/index.js";
	import EmptyState from "./empty-state.svelte";

	let {
		/** The search text, quoted in the title. */
		query = "",
		/** True when filters, not the search, rule everything out. */
		filtered = false,
		/** The same list with no search and no filters. */
		clearHref,
		/** What the list holds, for the filtered title: "members". */
		noun = "results",
		class: className,
	}: {
		query?: string;
		filtered?: boolean;
		clearHref: string;
		noun?: string;
		class?: string;
	} = $props();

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
