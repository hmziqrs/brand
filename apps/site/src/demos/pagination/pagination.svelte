<script lang="ts">
	import {
		Pagination,
		PaginationContent,
		PaginationEllipsis,
		PaginationItem,
		PaginationLink,
		PaginationNext,
		PaginationPrevious,
	} from "@hmziqrs/brand-svelte/ui/pagination";

	const count = 200;
	const perPage = 10;

	let page = $state(10);
</script>

<div class="flex min-w-0 flex-col gap-3">
	<Pagination {count} {perPage} bind:page>
		{#snippet children({ pages, currentPage })}
			<PaginationContent>
				<PaginationItem>
					<PaginationPrevious />
				</PaginationItem>
				{#each pages as item (item.key)}
					<PaginationItem>
						{#if item.type === "ellipsis"}
							<PaginationEllipsis />
						{:else}
							<PaginationLink page={item} isActive={currentPage === item.value} />
						{/if}
					</PaginationItem>
				{/each}
				<PaginationItem>
					<PaginationNext />
				</PaginationItem>
			</PaginationContent>
		{/snippet}
	</Pagination>
	<p class="text-sm text-muted-foreground">Page {page} of {Math.ceil(count / perPage)}</p>
</div>
