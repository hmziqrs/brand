<script lang="ts">
	import StatCard from "@hmziqrs/brand-svelte/blocks/app/metrics/stat-card.svelte";
</script>

<div class="grid min-w-0 gap-4 sm:grid-cols-2">
	<StatCard label="Active users" value="1,284" hint="Last 30 days" trend={{ change: 0.12, comparison: "vs last month" }} />
	<StatCard label="Open issues" value="48" status="pending" />
</div>
