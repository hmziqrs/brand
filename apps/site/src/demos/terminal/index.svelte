<script lang="ts">
	import TerminalBody from "@hmziqrs/brand-svelte/components/terminal-body.svelte";
	import TerminalLine from "@hmziqrs/brand-svelte/components/terminal-line.svelte";
	import TerminalWindow from "@hmziqrs/brand-svelte/components/terminal-window.svelte";
	import { type TerminalLineData } from "@hmziqrs/brand-svelte/components/terminal-line.js";

	const lines: TerminalLineData[] = [
		["cmd", "bun add @hmziqrs/brand-svelte"],
		["ok", "Added 1 package"],
		["note", "Start the docs site"],
		["cmd", "bun run dev"],
		["kv", "Status", "Ready"],
		["step", "Open", "/docs/"],
	];
</script>

<TerminalWindow title="Terminal">
	<TerminalBody>
		{#each lines as line}
			<TerminalLine {line} wrap />
		{/each}
	</TerminalBody>
</TerminalWindow>
