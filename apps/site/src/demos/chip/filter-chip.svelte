<script lang="ts">
	import FilterChip from "@hmziqrs/brand-svelte/blocks/app/collection/filter-chip.svelte";

	let value = $state<string[]>([]);
	const options = [
		{ value: "added", label: "Added", count: 3 },
		{ value: "fixed", label: "Fixed", count: 1 },
		{ value: "security", label: "Security" },
	];
</script>

<FilterChip label="Kind" name="kind" {options} {value} onChange={(next) => (value = next)} />
