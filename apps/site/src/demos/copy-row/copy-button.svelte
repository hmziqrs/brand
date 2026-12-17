<script lang="ts">
	import { CopyButton } from "@hmziqrs/brand-svelte";

	const install = "bun add @hmziqrs/brand-svelte";
</script>

<div class="flex min-w-0 flex-wrap items-center gap-4">
	<CopyButton text={install} label="Copy" />
	<CopyButton text={install} />
</div>
