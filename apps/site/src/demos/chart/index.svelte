<script lang="ts">
	import TrendChart from "@hmziqrs/brand-svelte/blocks/showcase/trend-chart.svelte";

	const points = [
		{ label: "Week 1", value: 1640, previous: 1420 },
		{ label: "Week 2", value: 1710, previous: 1498 },
		{ label: "Week 3", value: 1585, previous: 1502 },
		{ label: "Week 4", value: 1890, previous: 1571 },
		{ label: "Week 5", value: 1960, previous: 1603 },
		{ label: "Week 6", value: 1825, previous: 1588 },
		{ label: "Week 7", value: 2104, previous: 1690 },
		{ label: "Week 8", value: 2236, previous: 1744 },
	];
</script>

<div class="max-w-3xl">
	<TrendChart label="Visitors a week" {points} />
</div>
