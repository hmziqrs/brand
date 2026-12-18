<script lang="ts">
	import TablePagination from "@hmziqrs/brand-svelte/blocks/app/table/table-pagination.svelte";

	const members = Array.from({ length: 42 }, (_, index) => `Member ${index + 1}`);

	let page = $state(1);
	let pageSize = $state(10);
	const rows = $derived(members.slice((page - 1) * pageSize, page * pageSize));
</script>

<div class="flex min-w-0 flex-col rounded-control border border-border">
	<ul class="flex flex-col divide-y divide-border">
		{#each rows as row (row)}
			<li class="px-4 py-3 text-sm">{row}</li>
		{/each}
	</ul>
	<TablePagination
		{page}
		{pageSize}
		total={members.length}
		pageSizes={[10, 25]}
		onPage={(next) => (page = next)}
		onPageSize={(size) => {
			pageSize = size;
			page = 1;
		}}
	/>
</div>
