<script lang="ts">
	import RowActions from "@hmziqrs/brand-svelte/blocks/app/table/row-actions.svelte";
	import type { RowActionItem } from "@hmziqrs/brand-core/data";

	const rows = [
		{ name: "Invoice 1042", status: "Paid" },
		{ name: "Invoice 1043", status: "Sent" },
		{ name: "Invoice 1044", status: "Overdue" },
	];

	const items: RowActionItem[] = [
		{ label: "View", action: "view" },
		{ label: "Duplicate", action: "duplicate" },
		{ label: "Send reminder", action: "remind" },
		{ label: "Delete", action: "delete", tone: "destructive" },
	];
</script>

<ul class="flex w-full min-w-0 flex-col divide-y rounded-card border">
	{#each rows as row (row.name)}
		<li class="flex items-center justify-between gap-4 p-3">
			<div class="min-w-0">
				<p class="text-sm font-medium">{row.name}</p>
				<p class="text-sm text-muted-foreground">{row.status}</p>
			</div>
			<RowActions label={`Actions for ${row.name}`} {items} />
		</li>
	{/each}
</ul>
