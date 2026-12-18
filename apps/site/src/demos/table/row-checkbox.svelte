<script lang="ts">
	import RowCheckbox from "@hmziqrs/brand-svelte/blocks/app/table/row-checkbox.svelte";
	import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@hmziqrs/brand-svelte/ui/table";

	const members = [
		{ name: "Amara Osei", email: "amara@example.com", role: "Owner" },
		{ name: "Ben Carter", email: "ben@example.com", role: "Admin" },
		{ name: "Chloe Martin", email: "chloe@example.com", role: "Member" },
		{ name: "Dev Patel", email: "dev@example.com", role: "Member" },
		{ name: "Elena Ruiz", email: "elena@example.com", role: "Viewer" },
		{ name: "Farah Haddad", email: "farah@example.com", role: "Admin" },
	];

	let selected = $state<string[]>(["ben@example.com"]);

	function setRow(email: string, next: boolean) {
		selected = next ? [...selected, email] : selected.filter((item) => item !== email);
	}
</script>

<Table>
	<TableHeader>
		<TableRow>
			<TableHead><span class="sr-only">Select</span></TableHead>
			<TableHead>Name</TableHead>
			<TableHead>Role</TableHead>
		</TableRow>
	</TableHeader>
	<TableBody>
		{#each members as member (member.email)}
			<TableRow data-state={selected.includes(member.email) ? "selected" : undefined}>
				<TableCell>
					<RowCheckbox
						label={`Select ${member.name}`}
						checked={selected.includes(member.email)}
						onCheckedChange={(next) => setRow(member.email, next)}
					/>
				</TableCell>
				<TableCell class="font-medium">{member.name}</TableCell>
				<TableCell>{member.role}</TableCell>
			</TableRow>
		{/each}
	</TableBody>
</Table>
