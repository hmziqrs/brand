<script lang="ts">
	import ListRow from "@hmziqrs/brand-svelte/components/list-row.svelte";
	import FileText from "@lucide/svelte/icons/file-text";
	import Receipt from "@lucide/svelte/icons/receipt";
	import Users from "@lucide/svelte/icons/users";
</script>

<div class="flex w-full max-w-lg min-w-0 flex-col divide-y rounded-card ring-1 ring-foreground/10">
	<ListRow href="/docs/components/list-row/" class="px-4 py-3">
		{#snippet leading()}<FileText class="size-4 shrink-0 text-muted-foreground" />{/snippet}
		{#snippet title()}Brand guide{/snippet}
		{#snippet meta()}Updated 3 days ago{/snippet}
	</ListRow>
	<ListRow href="/docs/components/list-row/" class="px-4 py-3">
		{#snippet leading()}<Receipt class="size-4 shrink-0 text-muted-foreground" />{/snippet}
		{#snippet title()}Invoices{/snippet}
		{#snippet meta()}4 unpaid{/snippet}
	</ListRow>
	<ListRow href="/docs/components/list-row/" class="px-4 py-3">
		{#snippet leading()}<Users class="size-4 shrink-0 text-muted-foreground" />{/snippet}
		{#snippet title()}Team{/snippet}
		{#snippet meta()}8 members{/snippet}
	</ListRow>
</div>
