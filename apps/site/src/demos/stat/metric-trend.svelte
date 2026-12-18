<script lang="ts">
	import MetricTrend from "@hmziqrs/brand-svelte/blocks/app/metrics/metric-trend.svelte";
</script>

<div class="flex min-w-0 flex-col items-start gap-3">
	<MetricTrend change={0.12} comparison="vs last month" />
	<MetricTrend change={-0.04} comparison="vs last month" />
	<MetricTrend change={0} comparison="vs last month" />
</div>
