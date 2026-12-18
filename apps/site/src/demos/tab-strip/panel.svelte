<script lang="ts">
	import TabStrip from "@hmziqrs/brand-svelte/components/tab-strip.svelte";

	const items = [
		{ value: "overview", label: "Overview", count: 3 },
		{ value: "activity", label: "Activity" },
	];
</script>

<TabStrip variant="line" driver="panel" label="Project sections" {items} value="overview">
	{#snippet panel(item)}
		<p class="text-sm text-muted-foreground">Panel for {item.label}.</p>
	{/snippet}
</TabStrip>
