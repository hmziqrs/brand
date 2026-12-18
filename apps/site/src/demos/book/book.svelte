<script lang="ts">
	import Book from "@hmziqrs/brand-svelte/components/book.svelte";
</script>

<div class="grid min-w-0 grid-cols-1 gap-8 sm:grid-cols-3">
	<Book title="The discovery doc" note="About one week" tone="oxide">
		{#snippet art()}<span class="block text-sm">Problem, options, decision.</span>{/snippet}
		{#snippet back()}<span class="block text-sm font-medium">Write things down before you build.</span>{/snippet}
	</Book>
	<Book title="The architecture spec" note="Kept in the repo" tone="ink">
		{#snippet art()}<span class="block text-sm">Modules and their owners.</span>{/snippet}
		{#snippet back()}<span class="block text-sm font-medium">Check the owner before you change a module.</span>{/snippet}
	</Book>
	<Book title="The runbook" note="Weekly handoff" tone="paper">
		{#snippet art()}<span class="block text-sm">Deploy, check, roll back.</span>{/snippet}
		{#snippet back()}<span class="block text-sm font-medium">Run the steps in order. Stop at the first failed check.</span>{/snippet}
	</Book>
</div>
