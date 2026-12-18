<script lang="ts">
	import TerminalBody from "@hmziqrs/brand-svelte/components/terminal-body.svelte";
	import TerminalLine from "@hmziqrs/brand-svelte/components/terminal-line.svelte";
	import TerminalWindow from "@hmziqrs/brand-svelte/components/terminal-window.svelte";
	import { type TerminalLineData } from "@hmziqrs/brand-svelte/components/terminal-line.js";

	const lines: TerminalLineData[] = [
		["cmd", "bun run check:docs"],
		["note", "Checks the docs pages"],
		["ok", "Docs checks passed"],
		["kv", "Checked", "Pages, demos and props"],
		["step", "Open", "the docs page"],
	];
</script>

<TerminalWindow title="Terminal">
	<TerminalBody>
		{#each lines as line}
			<TerminalLine {line} wrap />
		{/each}
		<TerminalLine line={["note", "Long lines wrap onto the next row, so the full text stays visible in a narrow window."]} wrap />
	</TerminalBody>
</TerminalWindow>
