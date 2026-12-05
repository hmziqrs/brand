<script lang="ts">
	import { brandStrings } from "$brand/site.js";
	import { cn } from "$brand/utils.js";
	import { tokenize, type CodeFile, type CodeLanguage } from "./code-tokenize.js";
	import { nextCodeId } from "./code-id.js";
	import CodeTokens from "./code-tokens.svelte";
	import CopyButton from "./copy-button.svelte";
	import type { CodeBlockProps } from "@hmziq/brand-core/props";

	const t = brandStrings();

	let {
		code = "",
		lang = "text",
		label,
		/** Renders tabs and replaces `code` and `lang`. */
		files,
		copy = true,
		langChip = false,
		class: className,
	}: CodeBlockProps & { lang?: CodeLanguage; files?: CodeFile[]; class?: string } = $props();

	const list = $derived(files ?? [{ label: label ?? "", code, lang }]);
	let index = $state(0);
	const id = nextCodeId();
	const current = $derived(list[Math.min(index, list.length - 1)]);
	const lines = $derived(tokenize(current.code, current.lang ?? "text"));
	const bar = $derived(Boolean(files || label || langChip));
	const chip =
		"inline-flex h-5 items-center rounded-control border border-border px-2 py-0 font-mono text-xs text-muted-foreground";
</script>

	<div data-slot="code-block" class={cn("relative overflow-hidden rounded-card border", className)}>
		{#if bar}
			<div class="flex h-10 items-center justify-between gap-4 border-b pr-2 pl-4">
				<div class="flex min-w-0 items-center gap-3">
					{#if files}
						<div role="tablist" aria-label={t.code.versions} class="-ml-2 flex gap-1">
							{#each files as f, i (f.label)}
								<button
									type="button"
									role="tab"
									data-slot="code-tab"
									id={`${id}-tab-${i}`}
									aria-selected={i === index}
									aria-controls={`${id}-panel`}
									onclick={() => (index = i)}
									class="h-7 rounded-control px-3 text-xs text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-selected:bg-foreground/8 aria-selected:text-foreground"
								>
									{f.label}
								</button>
							{/each}
						</div>
					{:else if label}
						<span class="truncate text-xs text-muted-foreground">{label}</span>
					{/if}
					{#if langChip && current.lang}
						<span class={chip}>{current.lang}</span>
					{/if}
				</div>
				{#if copy}<CopyButton text={current.code} />{/if}
			</div>
		{/if}
	{#if copy && !bar}
		<div class="absolute top-2 right-2">
			<CopyButton text={current.code} />
		</div>
	{/if}
	<pre
		id={`${id}-panel`}
		data-slot="code-panel"
		data-code={current.code}
		role={files ? "tabpanel" : undefined}
		aria-labelledby={files ? `${id}-tab-${index}` : undefined}
		tabindex="0"
		class={cn(
			"overflow-x-auto px-4 py-4 font-mono outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset text-code text-(--code-foreground)",
			copy && !bar && "pr-12",
		)}
	><code>{#each lines as line, i (i)}<CodeTokens {line} />{#if i < lines.length - 1}{"\n"}{/if}{/each}</code></pre>
</div>
