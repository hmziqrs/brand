<script lang="ts">
	import ListRow from "@hmziqrs/brand-svelte/components/list-row.svelte";
	import { Button } from "@hmziqrs/brand-svelte/ui/button";
	import Receipt from "@lucide/svelte/icons/receipt";
	import Users from "@lucide/svelte/icons/users";
</script>

<div class="flex w-full max-w-lg min-w-0 flex-col divide-y rounded-card ring-1 ring-foreground/10">
	<ListRow href="/docs/components/list-row/" class="px-4 py-3">
		{#snippet leading()}<Receipt class="size-4 shrink-0 text-muted-foreground" />{/snippet}
		{#snippet title()}Invoices{/snippet}
		{#snippet meta()}4 unpaid, 1 overdue{/snippet}
	</ListRow>
	<ListRow class="px-4 py-3">
		{#snippet leading()}<Users class="size-4 shrink-0 text-muted-foreground" />{/snippet}
		{#snippet title()}Team seats{/snippet}
		{#snippet meta()}8 of 10 used{/snippet}
		{#snippet actions()}
			<Button variant="outline" size="sm">Manage</Button>
		{/snippet}
	</ListRow>
	<ListRow class="px-4 py-3">
		{#snippet title()}Release notes{/snippet}
	</ListRow>
</div>
