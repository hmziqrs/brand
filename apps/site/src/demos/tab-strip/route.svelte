<script lang="ts">
	import TabStrip from "@hmziqrs/brand-svelte/components/tab-strip.svelte";

	const items = [
		{ value: "overview", label: "Overview", href: "/docs/components/tab-strip/" },
		{ value: "drivers", label: "Drivers", href: "/docs/components/tab-strip/#pressed", count: 3 },
	];
</script>

<TabStrip variant="line" driver="route" label="Docs sections" {items} value="overview" />
