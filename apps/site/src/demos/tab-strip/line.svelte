<script lang="ts">
	import TabStrip from "@hmziqrs/brand-svelte/components/tab-strip.svelte";

	const items = [
		{ value: "all", label: "All", count: 12 },
		{ value: "open", label: "Open", count: 4 },
		{ value: "closed", label: "Closed" },
	];
	let status = $state("all");
</script>

<TabStrip variant="line" driver="pressed" label="Status" {items} value={status} onvaluechange={(next) => (status = next)} />
