<script lang="ts">
	import { Button } from "@hmziqrs/brand-svelte/ui/button";
	import InlineConfirm from "@hmziqrs/brand-svelte/blocks/app/actions/inline-confirm.svelte";

	let removed = $state(false);
</script>

<div class="flex min-w-0 flex-col gap-3">
	<p class="text-sm text-muted-foreground">{removed ? "Team notes removed." : "Team notes"}</p>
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
</div>
