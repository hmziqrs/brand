<script lang="ts">
	import CopyRow from "@hmziqrs/brand-svelte/components/copy-row.svelte";

	const check = "bunx hmziq-brand check";
</script>

<div class="flex min-w-0 flex-col items-start gap-4">
	<CopyRow class="w-full" value={check} kind="command" size="control" copy="icon" />
	<CopyRow class="w-full" value={check} kind="command" size="control" copy="none" />
</div>
