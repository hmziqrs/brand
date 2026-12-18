<script lang="ts">
	import StatCard from "@hmziqrs/brand-svelte/blocks/app/metrics/stat-card.svelte";
	import StatGrid from "@hmziqrs/brand-svelte/blocks/app/metrics/stat-grid.svelte";
</script>

<StatGrid columns={3}>
	<StatCard label="Open" value="12" hint="Across all projects" />
	<StatCard label="This week" value="8" />
	<StatCard label="Overdue" value="1" />
</StatGrid>
