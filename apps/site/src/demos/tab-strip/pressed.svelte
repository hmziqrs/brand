<script lang="ts">
	import TabStrip from "@hmziqrs/brand-svelte/components/tab-strip.svelte";

	const items = [
		{ value: "month", label: "Monthly" },
		{ value: "year", label: "Yearly", count: 2 },
	];
	let period = $state("month");
</script>

<TabStrip variant="segmented" driver="pressed" label="Billing period" {items} value={period} onvaluechange={(next) => (period = next)} />
