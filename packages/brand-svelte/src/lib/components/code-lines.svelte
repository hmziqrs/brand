<script lang="ts">
	import { cn } from "$brand/utils.js";
	import { tokenize } from "./code-tokenize.js";
	import CodeTokens from "./code-tokens.svelte";
	import type { CodeLinesProps } from "@hmziqrs/brand-core/props";

	let { code, lang = "rust", class: className }: CodeLinesProps & { class?: string } = $props();

	const lines = $derived(tokenize(code, lang));
</script>

<div role="presentation" class={cn("overflow-x-auto py-3 font-mono text-code text-(--code-foreground)", className)}>
	{#each lines as line, i (i)}
		<div class="grid grid-cols-[3rem_max-content] transition-colors hover:bg-primary/8">
			<span class="pr-6 text-right text-muted-foreground select-none">{i + 1}</span>
			<code class="pr-6 whitespace-pre">{#if line.length}<CodeTokens {line} />{:else}{" "}{/if}</code>
		</div>
	{/each}
</div>
