<script lang="ts">
	import Timeline from "@hmziqrs/brand-svelte/components/timeline.svelte";

	const steps = [
		{ title: "Draft", note: "Write the first version." },
		{ title: "Review", note: "Check the copy and the layout." },
		{ title: "Publish", note: "Put the page on the site." },
	];
</script>

<Timeline items={steps} class="max-w-md">
	{#snippet item(step)}
		<p class="text-base font-medium text-foreground">{step.title}</p>
		<p class="mt-1 text-sm text-muted-foreground">{step.note}</p>
	{/snippet}
</Timeline>
