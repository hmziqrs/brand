<script lang="ts">
	import RecordSheet from "@hmziqrs/brand-svelte/blocks/app/actions/record-sheet.svelte";
	import { Button } from "@hmziqrs/brand-svelte/ui/button";
	import { Input } from "@hmziqrs/brand-svelte/ui/input";
	import { Label } from "@hmziqrs/brand-svelte/ui/label";

	const savedName = "Quarterly report";
	let open = $state(false);
	let name = $state(savedName);
	const dirty = $derived(name !== savedName);

	function save(event: SubmitEvent) {
		event.preventDefault();
		open = false;
	}
</script>

<Button variant="outline" onclick={() => (open = true)}>Edit record</Button>

<RecordSheet
	bind:open
	title="Edit record"
	description="Change the name, then save."
	{dirty}
	pending={false}
	formId="record-sheet-form"
>
	<form id="record-sheet-form" class="flex flex-col gap-4" onsubmit={save}>
		<div class="flex flex-col gap-2">
			<Label for="record-sheet-name">Name</Label>
			<Input id="record-sheet-name" bind:value={name} />
		</div>
	</form>
</RecordSheet>
