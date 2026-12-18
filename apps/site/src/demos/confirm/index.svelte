<script lang="ts">
	import { Button } from "@hmziqrs/brand-svelte/ui/button";
	import InlineConfirm from "@hmziqrs/brand-svelte/blocks/app/actions/inline-confirm.svelte";

	let removed = $state(false);
</script>

<div class="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-card border p-4">
	<span class="text-sm">{removed ? "Q3 report draft removed." : "Q3 report draft"}</span>
	{#if !removed}
		<InlineConfirm
			destructive
			onConfirm={() => {
				removed = true;
			}}
		>
			{#snippet trigger({ open })}
				<Button type="button" variant="outline" size="sm" onclick={open}>Remove</Button>
			{/snippet}
		</InlineConfirm>
	{/if}
</div>
