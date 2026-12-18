<script lang="ts">
	import StatTile from "@hmziqrs/brand-svelte/components/stat-tile.svelte";
</script>

<div class="grid min-w-0 gap-4 sm:grid-cols-3">
	<StatTile value="1,284" label="Active users" detail="Up 12% from last month" accent />
	<StatTile value="48" label="Open issues" />
	<StatTile value="4.8k" label="Stars" tone="oxide" digits="dot" rings="brand" />
</div>
