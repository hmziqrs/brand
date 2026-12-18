<script lang="ts">
	import RailGroup from "@hmziqrs/brand-svelte/components/rail-group.svelte";
	import RailItem from "@hmziqrs/brand-svelte/components/rail-item.svelte";

	const start = { id: "parts-start", label: "Introduction", href: "/docs/" };
	const rail = { id: "parts-rail", label: "Rail", href: "/docs/components/rail/" };
</script>

<RailGroup title="Parts">
	<RailItem item={start} driver="route" current="parts-rail" />
	<RailItem item={rail} driver="route" current="parts-rail" />
</RailGroup>
