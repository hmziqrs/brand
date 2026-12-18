<script lang="ts">
	import AppTableFrame from "@hmziqrs/brand-svelte/blocks/app/table/app-table-frame.svelte";
	import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@hmziqrs/brand-svelte/ui/table";

	const members = [
		{ name: "Amara Osei", email: "amara@example.com", role: "Owner", status: "Active", last: "2 hours ago" },
		{ name: "Ben Carter", email: "ben@example.com", role: "Admin", status: "Active", last: "Yesterday" },
		{ name: "Chloe Martin", email: "chloe@example.com", role: "Member", status: "Invited", last: "Never" },
		{ name: "Dev Patel", email: "dev@example.com", role: "Member", status: "Active", last: "3 days ago" },
	];
</script>

<AppTableFrame stickyFirstColumn>
	<Table>
		<TableHeader>
			<TableRow>
				<TableHead>Name</TableHead>
				<TableHead>Email</TableHead>
				<TableHead>Role</TableHead>
				<TableHead>Status</TableHead>
				<TableHead>Last active</TableHead>
			</TableRow>
		</TableHeader>
		<TableBody>
			{#each members as member (member.email)}
				<TableRow>
					<TableCell class="font-medium">{member.name}</TableCell>
					<TableCell class="min-w-48">{member.email}</TableCell>
					<TableCell>{member.role}</TableCell>
					<TableCell>{member.status}</TableCell>
					<TableCell>{member.last}</TableCell>
				</TableRow>
			{/each}
		</TableBody>
	</Table>
</AppTableFrame>
