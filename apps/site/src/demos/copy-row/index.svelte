<script lang="ts">
	import { CommandBar, LinkBar } from "@hmziqrs/brand-svelte";

	const install = "bun add @hmziqrs/brand-svelte";
	const share = "https://brand.hmziq.rs/docs/components/copy-row/";
</script>

<div class="flex min-w-0 flex-col items-start gap-4">
	<CommandBar command={install} />
	<LinkBar url={share} />
</div>
