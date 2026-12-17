<script lang="ts">
	import { RailGroup, RailItem } from "@hmziqrs/brand-svelte";

	const start = { id: "parts-start", label: "Introduction", href: "/docs/" };
	const rail = { id: "parts-rail", label: "Rail", href: "/docs/components/rail/" };
</script>

<RailGroup title="Parts">
	<RailItem item={start} driver="route" current="parts-rail" />
	<RailItem item={rail} driver="route" current="parts-rail" />
</RailGroup>
