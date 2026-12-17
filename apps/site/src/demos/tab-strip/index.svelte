<script lang="ts">
	import { Segmented } from "@hmziqrs/brand-svelte";

	const options = [
		{ value: "list", label: "List" },
		{ value: "grid", label: "Grid" },
	];
	let layout = $state("list");
</script>

<Segmented label="Layout" {options} value={layout} onvaluechange={(next) => (layout = next)} />
