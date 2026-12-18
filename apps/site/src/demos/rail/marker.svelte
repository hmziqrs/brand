<script lang="ts">
	import Rail from "@hmziqrs/brand-svelte/components/rail.svelte";

	const items = [
	  { id: "intro", label: "Introduction", href: "/docs/" },
	  { id: "rail", label: "Rail", href: "/docs/components/rail/" },
	  { id: "rail-route", label: "Route driver", href: "/docs/components/rail/#route" },
	];
</script>

<Rail {items} driver="route" current="rail" marker label="Docs" />
