<script lang="ts">
	import DataState from "@hmziqrs/brand-svelte/blocks/app/states/data-state.svelte";
	import EmptyState from "@hmziqrs/brand-svelte/blocks/site/empty-state.svelte";
	import { Button } from "@hmziqrs/brand-svelte/ui/button";

	let status = $state<"pending" | "success">("success");

	function reload() {
		status = "pending";
		setTimeout(() => (status = "success"), 1200);
	}
</script>

<div class="flex min-w-0 flex-col gap-4">
	<div>
		<Button variant="outline" size="sm" onclick={reload}>Reload</Button>
	</div>
	<DataState {status} isEmpty>
		{#snippet loading()}
			<div class="h-4 w-40 animate-pulse rounded-control bg-muted motion-reduce:animate-none" aria-hidden="true"></div>
		{/snippet}
		{#snippet error()}<p class="text-sm">Projects could not load.</p>{/snippet}
		{#snippet empty()}<EmptyState size="inline" title="No projects yet." />{/snippet}
		{#snippet children()}<p class="text-sm">Your projects</p>{/snippet}
	</DataState>
</div>
