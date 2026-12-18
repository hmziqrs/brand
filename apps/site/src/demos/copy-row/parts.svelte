<script lang="ts">
	import Command from "@hmziqrs/brand-svelte/components/command.svelte";
	import CopyButton from "@hmziqrs/brand-svelte/components/copy-button.svelte";

	const install = "bun add @hmziqrs/brand-svelte";
</script>

<div class="flex min-w-0 flex-col items-start gap-4">
	<Command command={install} />
	<div class="flex min-w-0 flex-wrap items-center gap-4">
		<CopyButton text={install} label="Copy" />
		<CopyButton text={install} />
	</div>
</div>
