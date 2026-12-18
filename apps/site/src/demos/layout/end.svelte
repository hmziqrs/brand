<script lang="ts">
	import ReadingShell from "@hmziqrs/brand-svelte/blocks/content/reading-shell.svelte";
</script>

<ReadingShell>
	<p class="text-muted-foreground">The page text sits here.</p>
	{#snippet end()}
		<div class="flex flex-col gap-2 text-sm text-muted-foreground">
			<p>Contents rail</p>
			<p>Beside the page from the lg breakpoint.</p>
		</div>
	{/snippet}
</ReadingShell>
