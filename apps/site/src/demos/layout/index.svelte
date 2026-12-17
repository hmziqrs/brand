<script lang="ts">
	import { ReadingShell } from "@hmziqrs/brand-svelte";
</script>

<ReadingShell>
	{#snippet start()}
		<div class="flex flex-col gap-2 text-sm text-muted-foreground">
			<p>Start column</p>
			<p>Holds the menu or the page tree.</p>
		</div>
	{/snippet}
	<div class="flex flex-col gap-3">
		<h2 class="text-lg font-medium">Main column</h2>
		<p class="text-muted-foreground">The page text sits in the main column.</p>
	</div>
</ReadingShell>
