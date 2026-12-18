<script lang="ts">
	import { StatCard, StatGrid } from "@hmziqrs/brand-svelte";
</script>

<StatGrid columns={3}>
	<StatCard label="Open" value="12" hint="Across all projects" />
	<StatCard label="This week" value="8" />
	<StatCard label="Overdue" value="1" />
</StatGrid>
