<script lang="ts">
	import TabStrip from "@hmziqrs/brand-svelte/components/tab-strip.svelte";

	const items = [
		{ value: "list", label: "List" },
		{ value: "grid", label: "Grid" },
	];
	let layout = $state("list");
</script>

<TabStrip variant="segmented" driver="pressed" label="Layout" {items} value={layout} onvaluechange={(next) => (layout = next)} />
