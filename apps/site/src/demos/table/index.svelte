<script lang="ts">
	import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@hmziqrs/brand-svelte/ui/table";

	const invoices = [
		{ id: "INV-1042", client: "Northwind Studio", amount: "$1,280.00" },
		{ id: "INV-1043", client: "Harbor Pine", amount: "$640.00" },
		{ id: "INV-1044", client: "Lumen Labs", amount: "$2,925.00" },
	];
</script>

<Table>
	<TableHeader>
		<TableRow>
			<TableHead>Invoice</TableHead>
			<TableHead>Client</TableHead>
			<TableHead class="text-end">Amount</TableHead>
		</TableRow>
	</TableHeader>
	<TableBody>
		{#each invoices as invoice (invoice.id)}
			<TableRow>
				<TableCell class="font-medium">{invoice.id}</TableCell>
				<TableCell>{invoice.client}</TableCell>
				<TableCell class="text-end">{invoice.amount}</TableCell>
			</TableRow>
		{/each}
	</TableBody>
</Table>
