<script lang="ts">
	import { Timeline } from "@hmziqrs/brand-svelte";

	const milestones = [
		{ title: "Setup", note: "Install the kit and add the first page." },
		{ title: "Build", note: "Add the sections the page needs." },
		{ title: "Ship", note: "Publish the page." },
	];
</script>

<Timeline items={milestones} variant="rail" current={(milestone) => milestone.title === "Build"} class="max-w-md">
	{#snippet item(milestone)}
		<p class="text-base font-medium text-foreground">{milestone.title}</p>
		<p class="mt-1 text-sm text-muted-foreground">{milestone.note}</p>
	{/snippet}
</Timeline>
