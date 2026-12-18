<script lang="ts">
	import Rail from "@hmziqrs/brand-svelte/components/rail.svelte";

	const items = [
	{ id: "setup", label: "Setup", href: "#" },
	{ id: "build", label: "Build", href: "#" },
	{ id: "ship", label: "Ship", href: "#" },
];
</script>

<Rail {items} driver="static" current="build" numbered label="Steps" />
