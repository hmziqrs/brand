<script lang="ts">
	import ReadingShell from "@hmziqrs/brand-svelte/blocks/content/reading-shell.svelte";
</script>

<ReadingShell>
	{#snippet start()}
		<div class="flex flex-col gap-2 text-sm text-muted-foreground">
			<p>Route rail</p>
			<p>Holds the menu or the page tree.</p>
		</div>
	{/snippet}
	<div class="flex flex-col gap-3">
		<h2 class="text-lg font-medium">Main column</h2>
		<p class="text-muted-foreground">The page text sits in the main column.</p>
	</div>
	{#snippet end()}
		<div class="flex flex-col gap-2 text-sm text-muted-foreground">
			<p>Contents rail</p>
			<p>Holds the links to the headings on this page.</p>
		</div>
	{/snippet}
</ReadingShell>
