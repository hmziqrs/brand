<script lang="ts">
	import { TableStateRow } from "@hmziqrs/brand-svelte";
	import { Table, TableBody, TableHead, TableHeader, TableRow } from "@hmziqrs/brand-svelte/ui/table";
</script>

<Table>
	<TableHeader>
		<TableRow>
			<TableHead>Name</TableHead>
			<TableHead>Role</TableHead>
		</TableRow>
	</TableHeader>
	<TableBody>
		<TableStateRow colSpan={2}>
			<p class="px-4 py-8 text-center text-sm text-muted-foreground">No members match this search.</p>
		</TableStateRow>
	</TableBody>
</Table>
