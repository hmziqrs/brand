<script lang="ts">
	import { Segmented } from "@hmziqrs/brand-svelte";

	const options = [
		{ value: "day", label: "Day" },
		{ value: "week", label: "Week" },
		{ value: "month", label: "Month" },
	];
	let range = $state("week");
</script>

<Segmented label="Range" {options} value={range} onvaluechange={(next) => (range = next)} />
