<script lang="ts">
	import { Skeleton } from "@hmziqrs/brand-svelte/ui/skeleton";
	import { Table, TableBody, TableHead, TableHeader, TableRow } from "@hmziqrs/brand-svelte/ui/table";
</script>

<div class="flex w-full max-w-sm items-center gap-4">
	<Skeleton class="size-12 shrink-0 rounded-full" />
	<div class="flex min-w-0 flex-1 flex-col gap-2">
		<Skeleton class="h-4 w-3/4" />
		<Skeleton class="h-4 w-1/2" />
	</div>
</div>

<div class="flex w-full max-w-2xl flex-col gap-8">
	<Skeleton shape="text" lines={3} class="max-w-sm" />
	<Skeleton shape="stats" count={3} />
	<Skeleton shape="details" rows={3} />
	<Table>
		<TableHeader>
			<TableRow>
				<TableHead>Name</TableHead>
				<TableHead>Status</TableHead>
				<TableHead>Updated</TableHead>
				<TableHead>Owner</TableHead>
			</TableRow>
		</TableHeader>
		<TableBody>
			<Skeleton shape="table-rows" rows={3} columns={["40%", "20%", "20%", "20%"]} />
		</TableBody>
	</Table>
</div>
