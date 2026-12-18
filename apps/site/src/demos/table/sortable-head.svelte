<script lang="ts">
	import SortableHead from "@hmziqrs/brand-svelte/blocks/app/table/sortable-head.svelte";
	import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@hmziqrs/brand-svelte/ui/table";

	const members = [
		{ name: "Amara Osei", email: "amara@example.com", role: "Owner" },
		{ name: "Ben Carter", email: "ben@example.com", role: "Admin" },
		{ name: "Chloe Martin", email: "chloe@example.com", role: "Member" },
		{ name: "Dev Patel", email: "dev@example.com", role: "Member" },
		{ name: "Elena Ruiz", email: "elena@example.com", role: "Viewer" },
		{ name: "Farah Haddad", email: "farah@example.com", role: "Admin" },
	];

	let sorted = $state<"asc" | "desc">("asc");
	const rows = $derived(
		[...members].sort((a, b) => a.name.localeCompare(b.name) * (sorted === "asc" ? 1 : -1)),
	);

	function toggleSort() {
		sorted = sorted === "asc" ? "desc" : "asc";
	}
</script>

<Table>
	<TableHeader>
		<TableRow>
			<SortableHead label="Name" {sorted} onSort={toggleSort} />
			<TableHead>Role</TableHead>
		</TableRow>
	</TableHeader>
	<TableBody>
		{#each rows as member (member.email)}
			<TableRow>
				<TableCell class="font-medium">{member.name}</TableCell>
				<TableCell>{member.role}</TableCell>
			</TableRow>
		{/each}
	</TableBody>
</Table>
