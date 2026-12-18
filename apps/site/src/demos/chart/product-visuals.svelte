<script lang="ts">
	import TrendChart from "@hmziqrs/brand-svelte/blocks/showcase/trend-chart.svelte";

	const points = [
		{ label: "Day 1", value: 412, previous: 355 },
		{ label: "Day 2", value: 438, previous: 371 },
		{ label: "Day 3", value: 395, previous: 360 },
		{ label: "Day 4", value: 471, previous: 384 },
		{ label: "Day 5", value: 506, previous: 402 },
		{ label: "Day 6", value: 489, previous: 398 },
		{ label: "Day 7", value: 530, previous: 417 },
		{ label: "Day 8", value: 548, previous: 431 },
		{ label: "Day 9", value: 571, previous: 446 },
		{ label: "Day 10", value: 603, previous: 462 },
	];
</script>

<div class="max-w-3xl">
	<TrendChart label="Signups a day" {points} />
</div>
