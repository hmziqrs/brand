<script lang="ts">
	import { Command, CopyButton } from "@hmziqrs/brand-svelte";

	const install = "bun add @hmziqrs/brand-svelte";
</script>

<div class="flex min-w-0 flex-col items-start gap-4">
	<Command command={install} />
	<div class="flex min-w-0 flex-wrap items-center gap-4">
		<CopyButton text={install} label="Copy" />
		<CopyButton text={install} />
	</div>
</div>
