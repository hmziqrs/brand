<script lang="ts">
	import TerminalBody from "@hmziqrs/brand-svelte/components/terminal-body.svelte";
	import TerminalLine from "@hmziqrs/brand-svelte/components/terminal-line.svelte";
	import TerminalWindow from "@hmziqrs/brand-svelte/components/terminal-window.svelte";
	import { type TerminalLineData } from "@hmziqrs/brand-svelte/components/terminal-line.js";

	const lines: TerminalLineData[] = [
		["cmd", "bun run test"],
		["note", "Running the tests"],
		["ok", "All tests passed"],
	];
</script>

<TerminalWindow title="Terminal">
	<TerminalBody style={{ minHeight: "14rem" }}>
		{#each lines as line}
			<TerminalLine {line} />
		{/each}
	</TerminalBody>
</TerminalWindow>
