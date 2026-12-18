<script lang="ts">
	import AppTableFrame from "@hmziqrs/brand-svelte/blocks/app/table/app-table-frame.svelte";
	import BulkActionBar from "@hmziqrs/brand-svelte/blocks/app/collection/bulk-action-bar.svelte";
	import CollectionToolbar from "@hmziqrs/brand-svelte/blocks/app/collection/collection-toolbar.svelte";
	import RowCheckbox from "@hmziqrs/brand-svelte/blocks/app/table/row-checkbox.svelte";
	import SelectAllCheckbox from "@hmziqrs/brand-svelte/blocks/app/table/select-all-checkbox.svelte";
	import SortableHead from "@hmziqrs/brand-svelte/blocks/app/table/sortable-head.svelte";
	import TablePagination from "@hmziqrs/brand-svelte/blocks/app/table/table-pagination.svelte";
	import TableStateRow from "@hmziqrs/brand-svelte/blocks/app/table/table-state-row.svelte";
	import { Button } from "@hmziqrs/brand-svelte/ui/button";
	import { Skeleton } from "@hmziqrs/brand-svelte/ui/skeleton";
	import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@hmziqrs/brand-svelte/ui/table";

	type Mode = "data" | "empty" | "error" | "loading";

	const modes: { value: Mode; label: string }[] = [
		{ value: "data", label: "Data" },
		{ value: "empty", label: "Empty" },
		{ value: "error", label: "Error" },
		{ value: "loading", label: "Loading" },
	];

	const members = [
		{ name: "Amara Osei", email: "amara@example.com", role: "Owner" },
		{ name: "Ben Carter", email: "ben@example.com", role: "Admin" },
		{ name: "Chloe Martin", email: "chloe@example.com", role: "Member" },
		{ name: "Dev Patel", email: "dev@example.com", role: "Member" },
		{ name: "Elena Ruiz", email: "elena@example.com", role: "Viewer" },
		{ name: "Farah Haddad", email: "farah@example.com", role: "Admin" },
	];

	const emails = members.map((member) => member.email);
	let mode = $state<Mode>("data");
	let query = $state("");
	let selected = $state<string[]>([]);
	let sorted = $state<"asc" | "desc">("asc");
	let page = $state(1);
	let pageSize = $state(3);

	const matches = $derived(
		members.filter((member) => member.name.toLowerCase().includes(query.trim().toLowerCase())),
	);
	const matchEmails = $derived(matches.map((member) => member.email));
	const ordered = $derived(
		[...matches].sort((a, b) => a.name.localeCompare(b.name) * (sorted === "asc" ? 1 : -1)),
	);
	const rows = $derived(ordered.slice((page - 1) * pageSize, page * pageSize));
	const allSelected = $derived(matchEmails.length > 0 && matchEmails.every((email) => selected.includes(email)));
	const someSelected = $derived(!allSelected && matchEmails.some((email) => selected.includes(email)));

	function setVisible(next: boolean) {
		selected = next
			? [...new Set([...selected, ...matchEmails])]
			: selected.filter((email) => !matchEmails.includes(email));
	}

	function setRow(email: string, next: boolean) {
		selected = next ? [...selected, email] : selected.filter((item) => item !== email);
	}

	function setQuery(value: string) {
		query = value;
		page = 1;
	}

	function setPageSize(size: number) {
		pageSize = size;
		page = 1;
	}

	function toggleSort() {
		sorted = sorted === "asc" ? "desc" : "asc";
	}
</script>

<div class="flex min-w-0 flex-col gap-3">
	<div role="group" aria-label="Table state" class="flex flex-wrap gap-2">
		{#each modes as option (option.value)}
			<Button
				variant={mode === option.value ? "default" : "outline"}
				size="sm"
				aria-pressed={mode === option.value}
				onclick={() => (mode = option.value)}
			>
				{option.label}
			</Button>
		{/each}
	</div>
	<CollectionToolbar
		search={{ value: query, label: "Search members", placeholder: "Search members", onChange: setQuery }}
	>
		{#snippet count()}
			{matches.length} of {members.length} members
		{/snippet}
	</CollectionToolbar>
	{#if selected.length > 0}
		<BulkActionBar
			count={selected.length}
			total={emails.length}
			allIds={emails}
			onSelectAll={() => (selected = [...emails])}
			onClear={() => (selected = [])}
		>
			{#snippet actions()}
				<Button variant="outline" size="sm">Export</Button>
			{/snippet}
		</BulkActionBar>
	{/if}
	<AppTableFrame>
		<Table>
			<TableHeader>
				<TableRow>
					<TableHead>
						<SelectAllCheckbox checked={allSelected} indeterminate={someSelected} onCheckedChange={setVisible} />
					</TableHead>
					<SortableHead label="Name" sorted={sorted} onSort={toggleSort} />
					<TableHead>Role</TableHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{#if mode === "loading"}
					<Skeleton shape="table-rows" rows={3} columns={["2rem", "12rem", "6rem"]} />
				{:else if mode === "error"}
					<TableStateRow colSpan={3}>
						<div class="flex flex-wrap items-center justify-between gap-3 px-4 py-8 text-sm">
							<p class="text-destructive">Members could not be loaded.</p>
							<Button variant="outline" size="sm" onclick={() => (mode = "data")}>Try again</Button>
						</div>
					</TableStateRow>
				{:else if mode === "empty"}
					<TableStateRow colSpan={3}>
						<p class="px-4 py-8 text-center text-sm text-muted-foreground">No members yet.</p>
					</TableStateRow>
				{:else if rows.length === 0}
					<TableStateRow colSpan={3}>
						<p class="px-4 py-8 text-center text-sm text-muted-foreground">No members match this search.</p>
					</TableStateRow>
				{:else}
					{#each rows as member (member.email)}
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
				{/if}
			</TableBody>
		</Table>
	</AppTableFrame>
	{#if mode === "data"}
		<TablePagination
			page={page}
			{pageSize}
			total={matches.length}
			pageSizes={[3, 6]}
			onPage={(next) => (page = next)}
			onPageSize={setPageSize}
		/>
	{/if}
</div>
