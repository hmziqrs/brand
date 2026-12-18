<script lang="ts">
	import CopyRow from "@hmziqrs/brand-svelte/components/copy-row.svelte";

	const add = "bun add -g example-tool";
</script>

<div class="flex min-w-0 flex-col items-start gap-4">
	<CopyRow value={add} kind="command" size="card" copy="label" />
	<div class="w-72 max-w-full">
		<CopyRow value={add} kind="command" size="card" copy="label" />
	</div>
</div>
