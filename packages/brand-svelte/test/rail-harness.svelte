<script lang="ts">
	import Rail from "$brand/components/rail.svelte";

	let { persistKey, current = "rail" }: { persistKey?: string; current?: string } = $props();

	const groups = [
		{
			title: "Start",
			collapsible: true,
			items: [
				{ id: "intro", label: "Introduction", href: "/docs/" },
				{ id: "rail", label: "Rail", href: "/docs/components/rail/" },
			],
		},
		{
			title: "Reference",
			collapsible: true,
			badge: "New",
			items: [
				{ id: "props", label: "Props", href: "/docs/components/rail/props/" },
				{ id: "source", label: "Source", href: "https://github.com/hmziqrs/brand", external: true },
			],
		},
	];
</script>

<Rail {groups} driver="route" {current} marker label="Docs" {persistKey} />
