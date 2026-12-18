<script lang="ts">
	import TerminalBody from "@hmziqrs/brand-svelte/components/terminal-body.svelte";
	import TerminalLine from "@hmziqrs/brand-svelte/components/terminal-line.svelte";
	import TerminalWindow from "@hmziqrs/brand-svelte/components/terminal-window.svelte";
	import { type TerminalLineData } from "@hmziqrs/brand-svelte/components/terminal-line.js";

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
