<script lang="ts">
	import CatalogCard from "@hmziqrs/brand-svelte/components/catalog-card.svelte";

	const items = [
		{ id: "colors", label: "Colors", title: "Colors", line: "Brand and surface colors in one file.", letter: "C", tag: "Core" },
		{ id: "type", label: "Type", title: "Type", line: "Font sizes and line heights.", letter: "T" },
		{ id: "motion", label: "Motion", title: "Motion", line: "Timing curves for transitions.", letter: "M" },
	];

	let picked = $state("colors");
</script>

<div class="grid gap-3 sm:grid-cols-3">
	{#each items as item (item.id)}
		<CatalogCard {item} picked={picked === item.id} onpick={(id) => (picked = id)} />
	{/each}
</div>
