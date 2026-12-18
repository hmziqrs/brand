<script lang="ts">
	import { TerminalBody, TerminalLine, TerminalWindow } from "@hmziqrs/brand-svelte";
	import type { TerminalLineData } from "@hmziqrs/brand-svelte";

	const lines: TerminalLineData[] = [
		["cmd", "bun run build"],
		["ok", "Build finished"],
		["kv", "Output", "dist"],
	];
</script>

<TerminalWindow title="Terminal">
	<TerminalBody>
		{#each lines as line}
			<TerminalLine {line} />
		{/each}
	</TerminalBody>
</TerminalWindow>
