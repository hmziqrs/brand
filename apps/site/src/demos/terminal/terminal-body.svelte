<script lang="ts">
	import { TerminalBody, TerminalLine, TerminalWindow } from "@hmziqrs/brand-svelte";
	import type { TerminalLineData } from "@hmziqrs/brand-svelte";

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
