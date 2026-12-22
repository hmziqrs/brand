<script lang="ts">
	import { highlightShell, type ShellPart } from "./highlight-shell.svelte.js";

	let { command }: { command: string } = $props();

	const parts: ShellPart[] = $derived(highlightShell(command));
	const toneClass: Record<string, string> = {
		function: "text-(--code-token-function)",
		string: "text-(--code-token-string)",
		keyword: "text-(--code-token-keyword) whitespace-nowrap",
	};
</script>

{#each parts as part}
	{#if part.tone}
		<span class={toneClass[part.tone]}>{part.text}</span>
	{:else}
		{part.text}
	{/if}
{/each}
