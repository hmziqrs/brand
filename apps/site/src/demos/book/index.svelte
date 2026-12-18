<script lang="ts">
	import Book from "@hmziqrs/brand-svelte/components/book.svelte";
</script>

<div class="mx-auto w-full max-w-xs">
	<Book title="Field notes" note="2026 edition">
		{#snippet back()}<span class="block text-sm font-medium">Write down what surprised you while it is fresh.</span>{/snippet}
	</Book>
</div>
