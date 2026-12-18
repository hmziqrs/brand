<script lang="ts">
	import { Table, TableBody, TableHead, TableHeader, TableRow } from "@hmziqrs/brand-svelte/ui/table";
	import { TableSkeletonRows } from "@hmziqrs/brand-svelte";
</script>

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
		<TableSkeletonRows rows={3} columns={["40%", "20%", "20%", "20%"]} />
	</TableBody>
</Table>
