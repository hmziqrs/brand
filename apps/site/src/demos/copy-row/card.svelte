<script lang="ts">
	import CopyRow from "@hmziqrs/brand-svelte/components/copy-row.svelte";

	const install = "bun add @hmziqrs/brand-svelte";
	const share = "https://brand.hmziq.rs/docs/components/copy-row/";
</script>

<div class="flex min-w-0 flex-col items-start gap-4">
	<CopyRow class="w-full" value={install} kind="command" size="card" copy="label" />
	<CopyRow class="w-full" value={share} kind="url" size="card" copy="label" />
	<CopyRow class="w-full" value={install} kind="command" size="card" copy="none" />
</div>
